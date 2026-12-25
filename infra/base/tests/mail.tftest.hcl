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

run "the_code_sends_letters_only_from_our_address" {
  command = apply

  assert {
    condition = jsonencode(jsondecode(aws_iam_role_policy.task_mail.policy).Statement) == jsonencode([{
      Effect   = "Allow"
      Action   = "ses:SendEmail"
      Resource = ["arn:aws:ses:eu-central-1:123456789012:identity/you@example.com"]
    }])
    error_message = "A stolen container could write to people in the name of anybody."
  }

  # SES compares the address in `From` with what it has checked
  assert {
    condition     = output.mail_from == "Afisha <you@example.com>" && aws_iam_role_policy.task_mail.role == aws_iam_role.task.name
    error_message = "SES would refuse every letter."
  }
}
