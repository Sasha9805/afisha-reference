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
