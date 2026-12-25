mock_provider "aws" {}

# in place of the state of `base`: nobody goes to the bucket
override_data {
  target = data.terraform_remote_state.base
  values = {
    outputs = {
      vpc_id             = "vpc-0123456789abcdef0"
      public_subnet_ids  = ["subnet-public-a", "subnet-public-b"]
      private_subnet_ids = ["subnet-private-a", "subnet-private-b"]
      security_group_ids = { alb = "sg-alb", api = "sg-api", db = "sg-db", cache = "sg-cache" }
      api_repository_url = "123456789012.dkr.ecr.eu-central-1.amazonaws.com/afisha-api"
      log_group          = "/afisha/prod"
      execution_role_arn = "arn:aws:iam::123456789012:role/afisha-execution"
      task_role_arn      = "arn:aws:iam::123456789012:role/afisha-task"
      secret_arns = {
        DB_PASSWORD = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/DB_PASSWORD"
        JWT_SECRET  = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/JWT_SECRET"
      }
      secret_versions = { DB_PASSWORD = 1, JWT_SECRET = 1 }
    }
  }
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
    condition     = jsondecode(aws_ecs_task_definition.api.container_definitions)[0].image == "123456789012.dkr.ecr.eu-central-1.amazonaws.com/afisha-api@${var.image_digest}"
    error_message = "The image comes from our ECR, by digest."
  }

  assert {
    condition     = jsondecode(aws_ecs_task_definition.api.container_definitions)[0].readonlyRootFilesystem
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
      for e in jsondecode(aws_ecs_task_definition.api.container_definitions)[0].environment : !can(regex("PASSWORD|SECRET|TOKEN|KEY", e.name))
    ])
    error_message = "A secret under `environment` is seen by everybody who can read the task definition. Its place is in `secrets`."
  }

  assert {
    condition = { for s in jsondecode(aws_ecs_task_definition.api.container_definitions)[0].secrets : s.name => s.valueFrom } == {
      DB_PASSWORD = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/DB_PASSWORD"
      JWT_SECRET  = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/JWT_SECRET"
    }
    error_message = "The container does not get its two secrets."
  }
}

run "the_code_does_not_wear_the_role_that_reads_secrets" {
  command = apply

  assert {
    condition     = aws_ecs_task_definition.api.task_role_arn == "arn:aws:iam::123456789012:role/afisha-task" && aws_ecs_task_definition.api.execution_role_arn == "arn:aws:iam::123456789012:role/afisha-execution"
    error_message = "The two roles are mixed up: the code could read every secret."
  }
}
