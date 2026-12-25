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
    condition     = one(module.api.service.load_balancer).target_group_arn == aws_lb_target_group.api.arn && one(module.api.service.load_balancer).container_port == 3000
    error_message = "The service does not write its tasks into the target group."
  }

  # 20-30 seconds of a start on a quarter of a processor
  assert {
    condition     = module.api.service.health_check_grace_period_seconds >= 60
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
    condition     = module.api.task.container.stopTimeout > 8
    error_message = "SIGKILL would come before the application has finished."
  }

  assert {
    condition     = module.api.service.deployment_minimum_healthy_percent == 100
    error_message = "The old task would leave before the new one is ready."
  }
}

run "the_schedule_goes_in_one_place" {
  command = apply

  assert {
    condition = [
      for task in [module.api.task, module.worker.task] : task.family
      if contains(task.container.environment, { name = "CRON_ENABLED", value = "true" })
    ] == ["afisha-worker"]
    error_message = "Reminders would be made twice, or never."
  }

  assert {
    condition     = module.worker.service.deployment_maximum_percent == 100 && module.worker.service.desired_count == 1
    error_message = "During a deploy two workers would keep the schedule."
  }
}

run "a_dead_worker_is_noticed" {
  command = apply

  # the file is the same on both sides: who writes it and who looks at it
  assert {
    condition = strcontains(module.worker.task.container.healthCheck.command[1], one([
      for e in module.worker.task.container.environment : e.value if e.name == "HEARTBEAT_FILE"
    ]))
    error_message = "The health check looks at another file."
  }

  assert {
    condition     = length(module.worker.service.load_balancer) == 0 && length(module.worker.task.container.portMappings) == 0
    error_message = "The worker has no port."
  }
}

run "nobody_enters_a_container_by_default" {
  command = apply

  assert {
    condition     = !module.api.service.enable_execute_command && module.api.task.container.readonlyRootFilesystem && length(aws_iam_role_policy.shell) == 0
    error_message = "The shell is for one evening: `make up ARGS='-var shell=true'`."
  }
}

run "a_shell_needs_three_things_at_once" {
  command = apply

  variables {
    shell = true
  }

  assert {
    condition     = module.api.service.enable_execute_command && !module.api.task.container.readonlyRootFilesystem && length(aws_iam_role_policy.shell) == 1
    error_message = "The switch, the writable files and the right of the task role: without one of them the shell does not open."
  }
}
