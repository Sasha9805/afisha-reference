locals {
  # Everybody who may read the task definition sees these. Secrets are below, in `secrets`
  api_environment = {
    LOG_FORMAT = "json"
    LOG_LEVEL  = "log"

    TRUST_PROXY = "1" # the load balancer: the address of a person is in X-Forwarded-For

    DB_HOST = aws_db_instance.main.address
    DB_USER = aws_db_instance.main.username
    DB_NAME = aws_db_instance.main.db_name
    # the certificate of RDS is signed by AWS itself, Node does not know such a signature.
    # The Dockerfile puts the list of AWS into the image
    DB_SSL    = "true"
    DB_SSL_CA = "/app/certs/rds.pem"

    REDIS_HOST = aws_elasticache_replication_group.main.primary_endpoint_address
    REDIS_TLS  = "true"

    # the worker is another container
    WORKER_ENABLED = "false"
    CRON_ENABLED   = "false"
  }
}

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

  execution_role_arn = local.base.execution_role_arn # ECS starts the task with it
  task_role_arn      = local.base.task_role_arn      # our code works with it

  # an empty folder on the disk of the task, gone with the task.
  # It belongs to root if the Dockerfile has no VOLUME for the same path
  volume {
    name = "var"
  }

  container_definitions = jsonencode([{
    name      = "app"
    image     = "${local.base.api_repository_url}@${var.image_digest}"
    essential = true

    portMappings           = [{ containerPort = 3000, protocol = "tcp" }]
    readonlyRootFilesystem = true # as in compose.prod.yaml: a hole in the code cannot change the files
    stopTimeout            = 15   # seconds from SIGTERM to SIGKILL; the application gives itself 8
    mountPoints            = [{ sourceVolume = "var", containerPath = "/app/var" }]

    environment = [for name, value in local.api_environment : { name = name, value = value }]
    secrets     = [for name, arn in local.base.secret_arns : { name = name, valueFrom = arn }]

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
