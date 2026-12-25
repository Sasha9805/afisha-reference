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

run "the_database_is_never_public" {
  command = plan

  assert {
    condition     = aws_db_instance.main.publicly_accessible == false
    error_message = "The database must have no public address."
  }

  assert {
    condition     = toset(aws_db_subnet_group.main.subnet_ids) == toset(["subnet-private-a", "subnet-private-b"]) && aws_db_instance.main.vpc_security_group_ids == toset(["sg-db"])
    error_message = "The database must stand in the private subnets and wear the group `db`."
  }

  assert {
    condition     = one(aws_db_parameter_group.main.parameter).value == "1" && aws_db_instance.main.storage_encrypted
    error_message = "Without TLS on the way or without encryption on the disk."
  }
}

# one click in the console multiplies the bill; here it is a red test
run "the_database_is_the_cheapest_one" {
  command = plan

  assert {
    condition = alltrue([
      aws_db_instance.main.instance_class == "db.t4g.micro",
      aws_db_instance.main.multi_az == false,
      aws_db_instance.main.allocated_storage == 20,
      aws_db_instance.main.storage_type == "gp3",
      aws_db_instance.main.engine_lifecycle_support == "open-source-rds-extended-support-disabled",
    ])
    error_message = "This change costs money every hour. If it is meant, change the test in the same commit."
  }
}

run "the_password_is_not_in_the_state" {
  command = plan

  assert {
    condition     = aws_db_instance.main.password == null && aws_db_instance.main.password_wo_version == 1
    error_message = "Use `password_wo`: `password` stays in the state in clear."
  }
}

run "the_api_checks_whom_it_talks_to" {
  command = apply

  assert {
    condition = alltrue([
      for wanted in [{ name = "DB_SSL", value = "true" }, { name = "DB_SSL_CA", value = "/app/certs/rds.pem" }] :
      contains(jsondecode(aws_ecs_task_definition.api.container_definitions)[0].environment, wanted)
    ])
    error_message = "RDS refuses a connection without TLS: no pg_hba.conf entry ... no encryption."
  }
}
