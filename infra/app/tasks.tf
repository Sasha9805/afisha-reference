# The task definition: the text by which a container is started. It cannot be changed:
# every edit is a new revision, afisha-api:1, afisha-api:2, ...
resource "aws_ecs_task_definition" "api" {
  family                   = "afisha-api"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc" # every task has its own address

  # a quarter of a processor and half a GB: the smallest and the cheapest size of Fargate
  cpu    = 256
  memory = 512

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64" # the pipeline builds the image for this one
  }

  execution_role_arn = local.base.execution_role_arn

  container_definitions = jsonencode([{
    name      = "app"
    image     = "${local.base.api_repository_url}@${var.image_digest}"
    essential = true

    portMappings           = [{ containerPort = 3000, protocol = "tcp" }]
    readonlyRootFilesystem = true # as in compose.prod.yaml: a hole in the code cannot change the files

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = local.base.log_group
        awslogs-region        = var.region
        awslogs-stream-prefix = "api" # the stream: api/app/<id of the task>
      }
    }
  }])
}
