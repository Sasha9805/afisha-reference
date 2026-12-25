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

run "outside_there_is_only_https" {
  command = apply

  assert {
    condition     = aws_cloudfront_distribution.api.default_cache_behavior[0].viewer_protocol_policy == "https-only"
    error_message = "A password would go through the network as open text."
  }

  assert {
    condition     = output.api_url == "https://${aws_cloudfront_distribution.api.domain_name}"
    error_message = "The address for the application is not the one with HTTPS."
  }
}

run "answers_are_not_kept_and_headers_are_not_lost" {
  command = apply

  # one person would see the answer for another
  assert {
    condition     = aws_cloudfront_distribution.api.default_cache_behavior[0].cache_policy_id == "4135ea2d-6df8-44a3-9df3-4b5a84be39ad" # CachingDisabled
    error_message = "CloudFront must not keep the answers of the API."
  }

  assert {
    condition     = aws_cloudfront_distribution.api.default_cache_behavior[0].origin_request_policy_id == "216adef6-5c7f-47e4-b989-5492eafa07d3" # AllViewer
    error_message = "Without this policy the API does not get Authorization."
  }

  assert {
    condition     = contains(aws_cloudfront_distribution.api.default_cache_behavior[0].allowed_methods, "POST")
    error_message = "Only GET and HEAD go through by default."
  }
}

run "the_api_counts_two_proxies" {
  command = apply

  assert {
    condition     = contains(module.api.task.container.environment, { name = "TRUST_PROXY", value = "2" })
    error_message = "The limit of requests would count servers of CloudFront in place of people."
  }
}

run "a_star_is_not_an_origin" {
  command = plan

  variables {
    cors_origins = ["*"]
  }

  expect_failures = [var.cors_origins]
}

# the page and the API find each other without a person
run "the_page_knows_the_api_and_the_api_knows_the_page" {
  command = apply

  assert {
    condition     = jsondecode(aws_s3_object.web_config.content).apiUrl == output.api_url && aws_s3_object.web_config.key == "config.json"
    error_message = "The page would ask the API of yesterday."
  }

  assert {
    condition     = aws_s3_object.web_config.cache_control == "no-cache"
    error_message = "Without it CloudFront keeps the old address for a day."
  }

  assert {
    condition     = contains(module.api.task.container.environment, { name = "CORS_ORIGINS", value = "https://d111web.cloudfront.net" })
    error_message = "The browser would not give the answer of the API to our page."
  }
}
