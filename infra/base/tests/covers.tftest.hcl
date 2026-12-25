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

override_resource {
  target = aws_s3_bucket.covers
  values = {
    arn                         = "arn:aws:s3:::afisha-covers-made-up"
    bucket_regional_domain_name = "afisha-covers-made-up.s3.eu-central-1.amazonaws.com"
  }
}

run "the_code_may_only_put_and_delete_covers" {
  command = apply

  assert {
    condition = jsonencode(jsondecode(aws_iam_role_policy.task_covers.policy).Statement) == jsonencode([{
      Effect   = "Allow"
      Action   = ["s3:PutObject", "s3:DeleteObject"]
      Resource = "arn:aws:s3:::afisha-covers-made-up/covers/*"
    }])
    error_message = "The role of the task opens more than the covers."
  }

  assert {
    condition     = aws_iam_role_policy.task_covers.role == aws_iam_role.task.name
    error_message = "The right went to the execution role: the code would get AccessDenied."
  }
}

run "covers_come_from_their_own_bucket" {
  command = apply

  # the names of the files are inside the pattern: /covers/x.png is the key covers/x.png
  assert {
    condition = alltrue([
      for b in aws_cloudfront_distribution.web.ordered_cache_behavior :
      b.path_pattern == "/covers/*" && one([
        for o in aws_cloudfront_distribution.web.origin : o.domain_name if o.origin_id == b.target_origin_id
      ]) == aws_s3_bucket.covers.bucket_regional_domain_name
    ]) && length(aws_cloudfront_distribution.web.ordered_cache_behavior) == 1
    error_message = "/covers/* is looked for in the bucket of the page."
  }

  # a lost picture must be an error, not index.html
  assert {
    condition     = length(aws_cloudfront_distribution.web.ordered_cache_behavior[0].function_association) == 0
    error_message = "The function for pages stands in the way of the pictures."
  }

  assert {
    condition = alltrue([
      aws_s3_bucket_public_access_block.covers.block_public_acls,
      aws_s3_bucket_public_access_block.covers.block_public_policy,
      aws_s3_bucket_public_access_block.covers.ignore_public_acls,
      aws_s3_bucket_public_access_block.covers.restrict_public_buckets,
    ])
    error_message = "The bucket is open to the whole internet."
  }
}
