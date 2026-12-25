mock_provider "aws" {}

# in place of the state of `base`: nobody goes to the bucket
override_data {
  target = data.terraform_remote_state.base
  values = {
    outputs = {
      vpc_id = "vpc-0123456789abcdef0"
    }
  }
}

variables {
  state_bucket = "afisha-tfstate-k7example"
}

run "app_lives_in_the_network_of_base" {
  command = plan

  assert {
    condition     = output.vpc_id == "vpc-0123456789abcdef0"
    error_message = "app must take the network from the outputs of base."
  }
}
