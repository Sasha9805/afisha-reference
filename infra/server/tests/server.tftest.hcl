mock_provider "aws" {}

mock_provider "terraform" {
  source = "./tests/mocks/base"
}

variables {
  state_bucket = "afisha-tfstate-k7example"
}

run "a_container_cannot_take_the_keys_of_the_server" {
  command = plan

  assert {
    condition     = aws_instance.this.metadata_options[0].http_tokens == "required" && aws_instance.this.metadata_options[0].http_put_response_hop_limit == 1
    error_message = "A hole in the code would give away the role of the whole server."
  }
}

run "the_disk_is_encrypted_and_goes_with_the_server" {
  command = plan

  assert {
    condition     = aws_instance.this.root_block_device[0].encrypted && aws_instance.this.root_block_device[0].delete_on_termination != false
    error_message = "A disk without its server is paid for every month, and nobody remembers what is on it."
  }

  # `make left` finds a disk only by this
  assert {
    condition     = aws_instance.this.volume_tags["Project"] == "afisha"
    error_message = "A forgotten disk would not be in the list of `make left`."
  }
}

run "no_secrets_in_user_data" {
  command = plan

  assert {
    condition     = !can(regex("(?i)password|secret|token", aws_instance.this.user_data))
    error_message = "User data are read by everybody on the server, and by everybody who may look at it in the console."
  }
}

run "port_80_is_open_to_one_address" {
  command = plan

  variables {
    my_ip = "203.0.113.7"
  }

  assert {
    condition     = aws_vpc_security_group_ingress_rule.me[0].cidr_ipv4 == "203.0.113.7/32" && aws_vpc_security_group_ingress_rule.me[0].to_port == 80
    error_message = "Passwords go here as open text: nobody else may come."
  }
}

run "without_an_address_nobody_comes_in" {
  command = plan

  assert {
    condition     = length(aws_vpc_security_group_ingress_rule.me) == 0
    error_message = "A new server is open to somebody."
  }
}

run "the_whole_internet_is_not_an_address" {
  command = plan

  variables {
    my_ip = "0.0.0.0/0"
  }

  expect_failures = [var.my_ip]
}
