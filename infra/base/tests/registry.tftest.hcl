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

run "a_tag_always_means_the_same_image" {
  command = plan

  assert {
    condition     = aws_ecr_repository.api.image_tag_mutability == "IMMUTABLE"
    error_message = "A tag that can move: nobody knows any more what is in production."
  }
}

run "old_images_leave_by_themselves" {
  command = plan

  assert {
    condition = anytrue([
      for rule in jsondecode(aws_ecr_lifecycle_policy.api.policy).rules :
      try(rule.selection.tagPatternList, []) == ["*"] && rule.selection.countType == "imageCountMoreThan" && rule.selection.countNumber <= 10
    ])
    error_message = "Without a limit every build is paid for ever."
  }

  assert {
    condition = anytrue([
      for rule in jsondecode(aws_ecr_lifecycle_policy.api.policy).rules : rule.selection.tagStatus == "untagged"
    ])
    error_message = "Images without a tag must leave too."
  }
}
