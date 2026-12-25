mock_provider "aws" {
  source = "./tests/mocks/aws"
}

# this file looks at the module alone, not at the whole stack
variables {
  name = "test"
  cidr = "10.20.0.0/16"
  zones = {
    "eu-central-1a" = 0
    "eu-central-1b" = 1
  }
}

run "only_a_16_network_is_accepted" {
  command = plan

  module {
    source = "../modules/network"
  }

  variables {
    cidr = "10.20.0.0/28"
  }

  # the test is green when this variable is refused
  expect_failures = [var.cidr]
}

run "subnets_stand_in_two_zones_and_do_not_overlap" {
  command = plan

  module {
    source = "../modules/network"
  }

  assert {
    condition     = length(distinct([for s in aws_subnet.private : s.availability_zone])) == 2
    error_message = "A database asks for subnets in two zones."
  }

  assert {
    condition = sort([for s in concat(values(aws_subnet.public), values(aws_subnet.private)) : s.cidr_block]) == tolist([
      "10.20.0.0/24", "10.20.1.0/24", "10.20.100.0/24", "10.20.101.0/24",
    ])
    error_message = "The addresses have changed: AWS would make every subnet again."
  }
}

# `apply` of a mock: nothing is created, but every resource gets a made-up id,
# and the ids show who is connected to whom
run "only_public_subnets_see_the_internet" {
  command = apply

  module {
    source = "../modules/network"
  }

  assert {
    condition     = aws_route.internet.route_table_id == aws_route_table.public.id && aws_route.internet.gateway_id == aws_internet_gateway.this.id
    error_message = "The public table must lead to the internet gateway."
  }

  assert {
    condition     = alltrue([for a in aws_route_table_association.public : a.route_table_id == aws_route_table.public.id])
    error_message = "A public subnet has the wrong table."
  }

  assert {
    condition     = alltrue([for a in aws_route_table_association.private : a.route_table_id == aws_route_table.private.id])
    error_message = "A private subnet is connected to the way out."
  }
}
