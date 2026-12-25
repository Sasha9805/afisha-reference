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

run "a_tag_in_place_of_a_digest_is_refused" {
  command = plan

  variables {
    image_digest = "latest"
  }

  expect_failures = [var.image_digest]
}

run "the_container_is_the_same_as_in_compose" {
  command = apply # of a mock: nothing is created. The address of the database is known only after it

  assert {
    condition     = module.api.task.container.image == "123456789012.dkr.ecr.eu-central-1.amazonaws.com/afisha-api@${var.image_digest}"
    error_message = "The image comes from our ECR, by digest."
  }

  assert {
    condition     = module.api.task.container.readonlyRootFilesystem
    error_message = "The files of the image must not be writable."
  }
}

run "a_task_has_a_way_to_the_registry" {
  command = apply

  assert {
    condition = jsondecode(output.task_network).awsvpcConfiguration == {
      subnets        = ["subnet-public-a", "subnet-public-b"]
      securityGroups = ["sg-api"]
      assignPublicIp = "ENABLED"
    }
    error_message = "Without a public subnet and a public address the image cannot be taken: CannotPullContainerError."
  }
}

run "a_secret_is_a_name_not_a_value" {
  command = apply

  assert {
    condition = alltrue([
      for e in module.api.task.container.environment : !can(regex("PASSWORD|SECRET|TOKEN|KEY", e.name))
    ])
    error_message = "A secret under `environment` is seen by everybody who can read the task definition. Its place is in `secrets`."
  }

  assert {
    condition = { for s in module.api.task.container.secrets : s.name => s.valueFrom } == {
      DB_PASSWORD = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/DB_PASSWORD"
      JWT_SECRET  = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/JWT_SECRET"
    }
    error_message = "The container does not get its two secrets."
  }
}

run "the_code_does_not_wear_the_role_that_reads_secrets" {
  command = apply

  assert {
    condition     = module.api.task.task_role_arn == "arn:aws:iam::123456789012:role/afisha-task" && module.api.task.execution_role_arn == "arn:aws:iam::123456789012:role/afisha-execution"
    error_message = "The two roles are mixed up: the code could read every secret."
  }
}

# the scripts and the pipeline read only this
run "a_deploy_knows_where_to_go" {
  command = apply

  assert {
    condition     = join(" ", keys(jsondecode(aws_ssm_parameter.deploy.value))) == "api_task api_url cluster log_group task_network" && jsondecode(aws_ssm_parameter.deploy.value).api_url == output.api_url
    error_message = "infra/scripts/stack.sh waits for these names."
  }

  # the right in base/pipeline-deploy.tf is for this name only
  assert {
    condition     = aws_ssm_parameter.deploy.name == "/afisha/deploy" && aws_ecs_cluster.main.name == "afisha" && startswith(module.api.family, "afisha-")
    error_message = "The names in base/pipeline-deploy.tf are written by hand: change them too."
  }
}
