# What every task needs before it starts. It costs nothing by itself, so it stays here,
# and the log of yesterday is still there after `make down`
resource "aws_cloudwatch_log_group" "prod" {
  name = "/afisha/prod"

  # without this line a log is kept, and paid, for ever
  retention_in_days = 7
}

locals {
  # who may put on these two roles: only tasks of ECS
  trust_ecs_tasks = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
    }]
  })
}

# The execution role: ECS itself puts it on to START a task: to take the image, to open the log.
# The code inside the container never sees it
resource "aws_iam_role" "execution" {
  name               = "afisha-execution"
  assume_role_policy = local.trust_ecs_tasks
}

# Our own short list in place of the ready policy of AWS: that one opens every registry of the account
resource "aws_iam_role_policy" "execution" {
  name = "start-a-task"
  role = aws_iam_role.execution.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "LogInToEcr" # it cannot be limited to one registry
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Sid      = "TakeOurImage"
        Effect   = "Allow"
        Action   = ["ecr:BatchCheckLayerAvailability", "ecr:GetDownloadUrlForLayer", "ecr:BatchGetImage"]
        Resource = aws_ecr_repository.api.arn
      },
      {
        Sid      = "WriteTheLog"
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.prod.arn}:*"
      },
    ]
  })
}

# ECS reads the secrets at the start and puts them into the variables of the container.
# Without it a task stops before the first line of our code: ResourceInitializationError
resource "aws_iam_role_policy" "execution_secrets" {
  name = "read-our-secrets"
  role = aws_iam_role.execution.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "ssm:GetParameters"
      Resource = [for secret in aws_ssm_parameter.secret : secret.arn]
    }]
  })
}

# The task role: our CODE puts it on. It can do nothing yet: the code asks AWS for nothing.
# Files in S3 and letters through SES will be added here, never to the execution role
resource "aws_iam_role" "task" {
  name               = "afisha-task"
  assume_role_policy = local.trust_ecs_tasks
}
