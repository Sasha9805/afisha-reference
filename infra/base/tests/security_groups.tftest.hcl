mock_provider "aws" {}

variables {
  alert_email = "you@example.com"
}

override_data {
  target = data.aws_ec2_managed_prefix_list.cloudfront
  values = {
    id = "pl-0123456789abcdef0"
  }
}

run "no_port_is_open_to_an_address" {
  command = plan

  # 5432 "for a minute" would be red here, 22 too
  assert {
    condition = alltrue([
      for rule in aws_vpc_security_group_ingress_rule.this : rule.cidr_ipv4 == null && rule.cidr_ipv6 == null
    ])
    error_message = "A rule lets an address in. Name a group or the list of CloudFront."
  }

  assert {
    condition = alltrue([
      for rule in aws_vpc_security_group_egress_rule.this : rule.cidr_ipv4 == null || rule.from_port == 443 && rule.to_port == 443
    ])
    error_message = "Only HTTPS may go out to the internet."
  }
}

run "my_address_opens_only_the_load_balancer" {
  command = plan

  variables {
    my_ip = "203.0.113.7"
  }

  assert {
    condition = {
      for key, rule in aws_vpc_security_group_ingress_rule.this : key => [rule.cidr_ipv4, rule.from_port] if rule.cidr_ipv4 != null
    } == { alb_from_me = ["203.0.113.7/32", 80] }
    error_message = "One address may knock at port 80 of the load balancer, nothing more."
  }
}

run "the_whole_internet_is_not_my_address" {
  command = plan

  variables {
    my_ip = "0.0.0.0/0"
  }

  expect_failures = [var.my_ip]
}

# `apply` of a mock creates nothing; the made-up ids show who is named in which rule
run "the_chain_is_cloudfront_alb_api_data" {
  command = apply

  assert {
    condition     = aws_vpc_security_group_ingress_rule.this["alb_from_cloudfront"].prefix_list_id == "pl-0123456789abcdef0"
    error_message = "The load balancer is for CloudFront only."
  }

  assert {
    condition     = aws_vpc_security_group_ingress_rule.this["api_from_alb"].referenced_security_group_id == aws_security_group.this["alb"].id
    error_message = "The API is for the load balancer only."
  }

  assert {
    condition = alltrue([
      for rule in aws_vpc_security_group_ingress_rule.this : rule.referenced_security_group_id == aws_security_group.this["api"].id
      if contains([aws_security_group.this["db"].id, aws_security_group.this["cache"].id], rule.security_group_id)
    ])
    error_message = "The database and the cache are for the API only."
  }
}
