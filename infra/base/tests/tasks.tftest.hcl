mock_provider "aws" {}

variables {
  alert_email = "you@example.com"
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
