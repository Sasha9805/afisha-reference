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
  command = plan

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
  command = plan

  assert {
    condition = jsondecode(output.task_network).awsvpcConfiguration == {
      subnets        = ["subnet-public-a", "subnet-public-b"]
      securityGroups = ["sg-api"]
      assignPublicIp = "ENABLED"
    }
    error_message = "Without a public subnet and a public address the image cannot be taken: CannotPullContainerError."
  }
}
