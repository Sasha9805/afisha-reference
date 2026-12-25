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

run "the_bucket_is_closed" {
  command = plan

  assert {
    condition = alltrue([
      aws_s3_bucket_public_access_block.web.block_public_acls,
      aws_s3_bucket_public_access_block.web.block_public_policy,
      aws_s3_bucket_public_access_block.web.ignore_public_acls,
      aws_s3_bucket_public_access_block.web.restrict_public_buckets,
    ])
    error_message = "The files are for CloudFront. An open bucket has no https of ours, no limit, and a bill."
  }
}

run "only_our_distribution_reads_it" {
  command = apply

  assert {
    condition = jsonencode(jsondecode(aws_s3_bucket_policy.web.policy).Statement) == jsonencode([{
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.web.arn}/*"
      Condition = { StringEquals = { "AWS:SourceArn" = "arn:aws:cloudfront::123456789012:distribution/E0123456789ABC" } }
    }])
    error_message = "Without the condition the bucket is open to every distribution of every account."
  }

  # without a signature S3 answers 403 to CloudFront too
  assert {
    condition     = alltrue([for o in aws_cloudfront_distribution.web.origin : o.origin_access_control_id == aws_cloudfront_origin_access_control.s3.id]) && aws_cloudfront_origin_access_control.s3.signing_behavior == "always"
    error_message = "CloudFront does not sign its requests to S3."
  }
}

run "a_page_inside_the_application_opens" {
  command = apply

  assert {
    condition     = try(one(aws_cloudfront_distribution.web.default_cache_behavior[0].function_association).function_arn == aws_cloudfront_function.spa.arn, false)
    error_message = "/events/5 opened by a link would be 403."
  }
}
