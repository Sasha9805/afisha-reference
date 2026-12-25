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

run "there_is_one_copy_until_the_code_is_ready" {
  command = apply

  assert {
    condition     = aws_appautoscaling_target.api.min_capacity == 1 && aws_appautoscaling_target.api.max_capacity == 1
    error_message = "docs/second-copy.md: sockets, limits and covers live in one process."
  }

  # a mistake here is silent: the autoscaling would look after a service that does not exist
  assert {
    condition     = aws_appautoscaling_target.api.resource_id == "service/${output.cluster}/${module.api.service.name}"
    error_message = "The target is not our service."
  }
}

run "the_money_has_a_ceiling" {
  command = plan

  variables {
    api_copies = { min = 1, max = 40 }
  }

  expect_failures = [var.api_copies]
}
