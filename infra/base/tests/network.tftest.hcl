mock_provider "aws" {}

# this file looks at the module alone, not at the whole stack
run "only_a_16_network_is_accepted" {
  command = plan

  module {
    source = "../modules/network"
  }

  variables {
    name = "test"
    cidr = "10.20.0.0/28"
  }

  # the test is green when this variable is refused
  expect_failures = [var.cidr]
}
