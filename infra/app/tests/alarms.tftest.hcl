mock_provider "aws" {
  source = "./tests/mocks/aws"
}

# `terraform_remote_state` belongs to a provider too, it is built into Terraform
mock_provider "terraform" {
  source = "./tests/mocks/base"
}

variables {
  state_bucket = "afisha-tfstate-k7example"
  image_digest = "sha256:1111111111111111111111111111111111111111111111111111111111111111"
}

run "silence_is_understood_right" {
  command = apply

  # a dead thing sends no numbers. An alarm that waits for a number would sleep
  assert {
    condition = alltrue([
      for name in ["api-down", "worker-down", "db-disk"] : aws_cloudwatch_metric_alarm.this[name].treat_missing_data == "breaching"
    ])
    error_message = "When the service is dead there are no numbers at all: silence must be an alarm."
  }

  # at night nobody comes
  assert {
    condition     = aws_cloudwatch_metric_alarm.this["api-5xx"].treat_missing_data == "notBreaching"
    error_message = "No requests is not an error."
  }
}

run "every_alarm_has_a_reader" {
  command = apply

  assert {
    condition     = alltrue([for a in aws_cloudwatch_metric_alarm.this : contains(a.alarm_actions, "arn:aws:sns:eu-central-1:123456789012:afisha-alerts")])
    error_message = "An alarm without an address is only a red square that nobody sees."
  }

  # AWS does not check a name: with a mistake the alarm sleeps for ever
  assert {
    condition = (
      aws_cloudwatch_metric_alarm.this["log-errors"].metric_name == aws_cloudwatch_log_metric_filter.errors.metric_transformation[0].name &&
      aws_cloudwatch_metric_alarm.this["log-errors"].namespace == aws_cloudwatch_log_metric_filter.errors.metric_transformation[0].namespace
    )
    error_message = "The filter writes one number, the alarm reads another."
  }
}
