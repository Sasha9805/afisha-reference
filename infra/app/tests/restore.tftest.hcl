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

run "a_new_database_can_start_from_a_copy" {
  command   = apply
  state_key = "restored" # its own made-up state: here there was no database before

  variables {
    db_snapshot = "afisha-20270110-2130"
  }

  assert {
    condition     = aws_db_instance.main.snapshot_identifier == "afisha-20270110-2130"
    error_message = "The name of the snapshot does not reach the database."
  }
}

run "an_ordinary_database" {
  command = apply
}

run "a_living_database_is_not_replaced_by_a_copy" {
  command = plan # goes on with the state of the run before

  variables {
    db_snapshot = "afisha-20270110-2130"
  }

  # a mock does not know which change means "delete and make again", so we look at the value itself
  assert {
    condition     = aws_db_instance.main.snapshot_identifier != "afisha-20270110-2130"
    error_message = "Terraform is going to delete the living database and make another. All data would be lost."
  }
}
