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

run "requests_go_only_to_a_ready_task" {
  command = apply

  assert {
    condition     = aws_lb_target_group.api.health_check[0].path == "/health/ready" && aws_lb_target_group.api.target_type == "ip"
    error_message = "`/health` says «alive»; `/health/ready` says «you may send people here»."
  }

  assert {
    condition     = one(aws_ecs_service.api.load_balancer).target_group_arn == aws_lb_target_group.api.arn && one(aws_ecs_service.api.load_balancer).container_port == 3000
    error_message = "The service does not write its tasks into the target group."
  }

  # 20-30 seconds of a start on a quarter of a processor
  assert {
    condition     = aws_ecs_service.api.health_check_grace_period_seconds >= 60
    error_message = "ECS would kill the task before it has started."
  }
}

# four numbers from three places must agree: 5 s (TimeoutInterceptor), 8 s (limitShutdown), and these two
run "a_deploy_does_not_cut_requests" {
  command = apply

  assert {
    condition     = tonumber(aws_lb_target_group.api.deregistration_delay) > 5
    error_message = "The longest request is 5 seconds: the task would leave before it is answered."
  }

  assert {
    condition     = jsondecode(aws_ecs_task_definition.api.container_definitions)[0].stopTimeout > 8
    error_message = "SIGKILL would come before the application has finished."
  }

  assert {
    condition     = aws_ecs_service.api.deployment_minimum_healthy_percent == 100
    error_message = "The old task would leave before the new one is ready."
  }
}
