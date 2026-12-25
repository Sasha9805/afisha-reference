mock_provider "aws" {
  source = "./tests/mocks/aws"
}

variables {
  alert_email       = "you@example.com"
  github_repository = "repo:me@123/afisha@456"
}

override_data {
  target = data.aws_ec2_managed_prefix_list.cloudfront
  values = {
    id = "pl-0123456789abcdef0"
  }
}

run "a_log_does_not_live_for_ever" {
  command = plan

  assert {
    condition     = aws_cloudwatch_log_group.prod.retention_in_days == 7
    error_message = "A log group without a term keeps everything and is paid every month."
  }
}

# `apply` of a mock creates nothing, but the made-up ARNs are known after it
run "the_execution_role_opens_only_ours" {
  command = apply

  assert {
    condition = alltrue([
      for s in jsondecode(aws_iam_role_policy.execution.policy).Statement : s.Resource != "*" || s.Action == "ecr:GetAuthorizationToken"
    ])
    error_message = "A star in `Resource`: the role would open what belongs to others."
  }
}

run "only_ecs_reads_the_secrets_and_only_ours" {
  command = apply

  assert {
    condition = jsondecode(aws_iam_role_policy.execution_secrets.policy).Statement[0] == {
      Effect   = "Allow"
      Action   = "ssm:GetParameters"
      Resource = [aws_ssm_parameter.secret["DB_PASSWORD"].arn, aws_ssm_parameter.secret["JWT_SECRET"].arn]
    }
    error_message = "The execution role must read our two parameters and nothing else."
  }

  assert {
    condition     = aws_iam_role_policy.execution_secrets.role == aws_iam_role.execution.name && aws_iam_role.execution.name != aws_iam_role.task.name
    error_message = "The right to read secrets has gone to the role of the code."
  }
}

run "the_value_of_a_secret_is_not_in_the_state" {
  command = apply

  assert {
    condition     = alltrue([for s in aws_ssm_parameter.secret : s.type == "SecureString" && try(s.value_wo_version >= 1, false)])
    error_message = "Write the value through `value_wo`: `value` would stay in the state."
  }
}
