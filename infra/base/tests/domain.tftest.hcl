mock_provider "aws" {
  source = "./tests/mocks/aws"
}

variables {
  alert_email       = "you@example.com"
  github_repository = "repo:me@123/afisha@456"
}

override_data {
  target = data.aws_ec2_managed_prefix_list.cloudfront
  values = {
    id = "pl-0123456789abcdef0"
  }
}

# only what the module gives out: a mock cannot make up the three keys of DKIM
override_module {
  target = module.domain
  outputs = {
    zone_id           = "Z0123456789EXAMPLE"
    name_servers      = ["ns-1.awsdns-01.com", "ns-2.awsdns-02.net", "ns-3.awsdns-03.org", "ns-4.awsdns-04.co.uk"]
    certificate_arn   = "arn:aws:acm:us-east-1:123456789012:certificate/made-up"
    mail_identity_arn = "arn:aws:ses:eu-central-1:123456789012:identity/afisha.example"
  }
}

run "without_a_name_there_is_nothing_to_pay_for" {
  command = plan

  assert {
    condition     = length(module.domain) == 0 && length(aws_route53_record.web) == 0 && output.own_name == null
    error_message = "A zone is $0.5 a month, and nobody has asked for it."
  }
}

# the seller of the name does not know our servers yet: a certificate would wait for more than an hour
run "a_new_name_changes_nothing_yet" {
  command = apply

  variables {
    domain = { name = "afisha.example", delegated = false }
  }

  assert {
    condition     = length(aws_cloudfront_distribution.web.aliases) == 0 && output.own_name == null
    error_message = "CloudFront does not take a name without a ready certificate."
  }

  assert {
    condition     = output.mail_from == "Afisha <you@example.com>"
    error_message = "SES does not know the name yet, every letter would be refused."
  }
}

run "a_ready_name_goes_everywhere" {
  command = apply

  variables {
    domain = { name = "afisha.example", delegated = true }
  }

  assert {
    condition     = aws_cloudfront_distribution.web.aliases == toset(["afisha.example"]) && startswith(aws_cloudfront_distribution.web.viewer_certificate[0].acm_certificate_arn, "arn:aws:acm:us-east-1:")
    error_message = "CloudFront takes certificates only from us-east-1."
  }

  assert {
    condition     = output.web_url == "https://afisha.example" && output.mail_from == "Afisha <no-reply@afisha.example>"
    error_message = "Somebody still uses the old name."
  }

  assert {
    condition     = length(aws_route53_record.web) == 1
    error_message = "The page has no address."
  }
}

run "an_address_is_not_a_name" {
  command = plan

  variables {
    domain = { name = "https://afisha.example/", delegated = false }
  }

  expect_failures = [var.domain]
}
