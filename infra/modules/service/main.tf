locals {
  container = {
    name      = "app"
    image     = var.image
    command   = var.command
    essential = true

    portMappings = var.load_balancer == null ? [] : [{ containerPort = var.load_balancer.port, protocol = "tcp" }]
    stopTimeout  = 15 # seconds from SIGTERM to SIGKILL; the application gives itself 8

    # as in compose.prod.yaml: a hole in the code cannot change the files.
    # A shell does not work so: the agent of AWS writes its own files into the container
    readonlyRootFilesystem = !var.shell
    linuxParameters        = { initProcessEnabled = var.shell } # somebody must bury the processes of the shell
    mountPoints            = [{ sourceVolume = "var", containerPath = "/app/var" }]

    environment = [for name, value in var.environment : { name = name, value = value }]
    secrets     = [for name, arn in var.secret_arns : { name = name, valueFrom = arn }]

    healthCheck = var.health_command == null ? null : {
      command     = ["CMD-SHELL", var.health_command]
      interval    = 15
      timeout     = 5
      retries     = 3
      startPeriod = 90 # a quarter of a processor starts our application for 20-30 seconds
    }

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = var.log_group
        awslogs-region        = var.region
        awslogs-stream-prefix = var.name # the stream: <name>/app/<id of the task>
      }
    }
  }
}

# The task definition: the text by which a container is started. It cannot be changed:
# every edit is a new revision, afisha-api:1, afisha-api:2, ...
resource "aws_ecs_task_definition" "this" {
  family                   = "afisha-${var.name}"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc" # every task has its own address

  # a quarter of a processor and half a GB: the smallest and the cheapest size of Fargate
  cpu    = 256
  memory = 512

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64" # the pipeline builds the image for this one
  }

  execution_role_arn = var.execution_role_arn # ECS starts the task with it
  task_role_arn      = var.task_role_arn      # our code works with it

  # an empty folder on the disk of the task, gone with the task.
  # It belongs to root if the Dockerfile has no VOLUME for the same path
  volume {
    name = "var"
  }

  # what is `null` is not sent: ECS does not like empty fields
  container_definitions = jsonencode([{ for key, value in local.container : key => value if value != null }])
}

# A service: "one such task must always run". A task has died: another one starts
resource "aws_ecs_service" "this" {
  name            = var.name
  cluster         = var.cluster_id
  task_definition = aws_ecs_task_definition.this.arn
  launch_type     = "FARGATE"
  desired_count   = 1

  network_configuration {
    subnets          = var.subnet_ids
    security_groups  = var.security_group_ids
    assign_public_ip = true # the way out to ECR; the security group lets in only the load balancer
  }

  dynamic "load_balancer" {
    for_each = var.load_balancer[*]

    content {
      target_group_arn = load_balancer.value.target_group_arn
      container_name   = local.container.name
      container_port   = load_balancer.value.port
    }
  }

  # Without a pause the load balancer says "sick", ECS kills the task, and so for ever
  health_check_grace_period_seconds = var.load_balancer == null ? null : 90

  # two copies for a minute of a deploy: the new one starts first. Or never two: the old one leaves first
  deployment_minimum_healthy_percent = var.never_two ? 0 : 100
  deployment_maximum_percent         = var.never_two ? 100 : 200

  # New tasks die or do not become healthy, three in a row: the deploy is stopped and the old text
  # comes back by itself. Without it ECS starts dead tasks for ever, and each one is paid
  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  enable_execute_command = var.shell

  propagate_tags = "SERVICE" # the tag Project on every task: `make left` sees it

  # which revision runs is the business of infra/scripts/deploy.sh, how many copies: of the autoscaling.
  # Otherwise every `make up` would bring back the image and the number that Terraform remembers
  lifecycle {
    ignore_changes = [task_definition, desired_count]
  }
}
