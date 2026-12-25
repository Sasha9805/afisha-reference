data "aws_caller_identity" "me" {}

locals {
  # the things of `app` do not exist while it is down, so their names are written by hand
  arn = {
    ssm = "arn:aws:ssm:${var.region}:${data.aws_caller_identity.me.account_id}"
    ecs = "arn:aws:ecs:${var.region}:${data.aws_caller_identity.me.account_id}"
  }
}

# What infra/scripts/deploy.sh does, line by line, and nothing else. But do not think that it is little:
# who may start any command with the role of our code can read all that our code reads
resource "aws_iam_role_policy" "ci_deploy" {
  name = "deploy"
  role = aws_iam_role.ci_deploy.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "WhatIsRunning"
        Effect   = "Allow"
        Action   = "ssm:GetParameter"
        Resource = "${local.arn.ssm}:parameter/afisha/deploy"
      },
      {
        Sid      = "IsThereSuchAnImage"
        Effect   = "Allow"
        Action   = "ecr:DescribeImages"
        Resource = aws_ecr_repository.api.arn
      },
      {
        Sid      = "ReadTheText" # it cannot be limited to our texts
        Effect   = "Allow"
        Action   = "ecs:DescribeTaskDefinition"
        Resource = "*"
      },
      {
        Sid      = "WriteTheText"
        Effect   = "Allow"
        Action   = "ecs:RegisterTaskDefinition"
        Resource = "${local.arn.ecs}:task-definition/afisha-*:*"
      },
      {
        Sid      = "TagWhatIsNew"
        Effect   = "Allow"
        Action   = "ecs:TagResource"
        Resource = ["${local.arn.ecs}:task-definition/afisha-*:*", "${local.arn.ecs}:task/afisha/*"]
        Condition = {
          StringEquals = { "ecs:CreateAction" = ["RegisterTaskDefinition", "RunTask"] }
        }
      },
      {
        Sid      = "GiveTheTwoRoles" # without it: «is not authorized to perform iam:PassRole»
        Effect   = "Allow"
        Action   = "iam:PassRole"
        Resource = [aws_iam_role.execution.arn, aws_iam_role.task.arn]
        Condition = {
          StringEquals = { "iam:PassedToService" = "ecs-tasks.amazonaws.com" }
        }
      },
      {
        Sid      = "Migrate"
        Effect   = "Allow"
        Action   = "ecs:RunTask"
        Resource = "${local.arn.ecs}:task-definition/afisha-api:*"
        Condition = {
          ArnEquals = { "ecs:cluster" = "${local.arn.ecs}:cluster/afisha" }
        }
      },
      {
        Sid      = "WaitForTheMigration"
        Effect   = "Allow"
        Action   = ["ecs:DescribeTasks", "ecs:StopTask"]
        Resource = "${local.arn.ecs}:task/afisha/*"
      },
      {
        Sid      = "PrintItsLog"
        Effect   = "Allow"
        Action   = "logs:FilterLogEvents"
        Resource = "${aws_cloudwatch_log_group.prod.arn}:*"
      },
      {
        Sid      = "MoveTheServices"
        Effect   = "Allow"
        Action   = ["ecs:UpdateService", "ecs:DescribeServices"]
        Resource = "${local.arn.ecs}:service/afisha/*"
      },
    ]
  })
}
