# One image, two services: the API answers people, the worker takes jobs from the queue
locals {
  image = "${local.base.api_repository_url}@${var.image_digest}"

  # Everybody who may read the task definition sees these. Secrets go by `secret_arns`
  environment = {
    LOG_FORMAT = "json"
    LOG_LEVEL  = "log"

    # the SDK of AWS does not guess it. The keys it takes from the role of the task by itself
    AWS_REGION = var.region

    DB_HOST = aws_db_instance.main.address
    DB_USER = aws_db_instance.main.username
    DB_NAME = aws_db_instance.main.db_name
    # the certificate of RDS is signed by AWS itself, Node does not know such a signature.
    # The Dockerfile puts the list of AWS into the image
    DB_SSL    = "true"
    DB_SSL_CA = "/app/certs/rds.pem"

    REDIS_HOST = aws_elasticache_replication_group.main.primary_endpoint_address
    REDIS_TLS  = "true"
  }
}

module "api" {
  source = "../modules/service"

  name  = "api"
  image = local.image
  environment = merge(local.environment, {
    # CloudFront and the load balancer: both add an address to the end of X-Forwarded-For.
    # The one of the person is the second from the end; everything before it the person could write
    TRUST_PROXY = "2"

    # our own page and those that somebody has named
    CORS_ORIGINS = join(",", concat([local.base.web_url], var.cors_origins))

    # the disk of a task dies with the task. People take the covers from CloudFront, past the API
    COVERS_BUCKET = local.base.covers_bucket
    COVERS_URL    = local.base.web_url

    # letters and the schedule are the work of the worker
    WORKER_ENABLED = "false"
    CRON_ENABLED   = "false"
  })
  secret_arns = local.base.secret_arns

  load_balancer = { target_group_arn = aws_lb_target_group.api.arn, port = 3000 }
  shell         = var.shell

  cluster_id         = aws_ecs_cluster.main.id
  subnet_ids         = local.base.public_subnet_ids
  security_group_ids = [local.base.security_group_ids["api"]]
  execution_role_arn = local.base.execution_role_arn
  task_role_arn      = local.base.task_role_arn
  log_group          = local.base.log_group
  region             = var.region

  # the target group must already belong to a load balancer
  depends_on = [aws_lb_listener.http]
}

module "worker" {
  source = "../modules/service"

  name    = "worker"
  image   = local.image
  command = ["node", "dist/worker"]
  environment = merge(local.environment, {
    WORKER_ENABLED = "true"
    CRON_ENABLED   = "true"
    HEARTBEAT_FILE = "/app/var/worker.alive"

    # without these two the letters go to the log
    MAIL_SES  = "true"
    MAIL_FROM = local.base.mail_from
  })
  secret_arns = local.base.secret_arns

  # Nobody knocks at a container without a port. The worker touches a file every 10 seconds;
  # a file older than a minute means that the process is dead or stuck
  health_command = "test -n \"$(find /app/var/worker.alive -mmin -1)\""

  # the schedule must not go in two places at once. The queue waits while there is no worker
  never_two = true

  cluster_id         = aws_ecs_cluster.main.id
  subnet_ids         = local.base.public_subnet_ids
  security_group_ids = [local.base.security_group_ids["api"]]
  execution_role_arn = local.base.execution_role_arn
  task_role_arn      = local.base.task_role_arn
  log_group          = local.base.log_group
  region             = var.region
}

# the API has moved into the module; a running one must not be made again
moved {
  from = aws_ecs_task_definition.api
  to   = module.api.aws_ecs_task_definition.this
}

moved {
  from = aws_ecs_service.api
  to   = module.api.aws_ecs_service.this
}

# The way into a running container, only while `shell = true`. `make down` takes the right away again
resource "aws_iam_role_policy" "shell" {
  count = var.shell ? 1 : 0

  name = "shell"
  role = local.base.task_role_name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "ssmmessages:CreateControlChannel",
        "ssmmessages:CreateDataChannel",
        "ssmmessages:OpenControlChannel",
        "ssmmessages:OpenDataChannel",
      ]
      Resource = "*" # this service knows no narrower one
    }]
  })
}
