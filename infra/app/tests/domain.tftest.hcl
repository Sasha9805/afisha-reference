mock_provider "aws" {
  source = "./tests/mocks/aws"
}

mock_provider "terraform" {
  source = "./tests/mocks/base"
}

variables {
  state_bucket = "afisha-tfstate-k7example"
  image_digest = "sha256:1111111111111111111111111111111111111111111111111111111111111111"
}

run "without_a_name_the_api_has_the_one_of_cloudfront" {
  command = apply

  assert {
    condition     = length(aws_route53_record.api) == 0 && output.api_url == "https://${aws_cloudfront_distribution.api.domain_name}"
    error_message = "There is no name, and somebody uses it."
  }
}
