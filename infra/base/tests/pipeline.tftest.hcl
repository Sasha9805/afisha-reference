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

run "only_our_repository_puts_on_the_roles" {
  command = apply

  # StringLike with a star is how strangers come in
  assert {
    condition = alltrue([
      for trust in values(local.trust_github) :
      join(" ", keys(jsondecode(trust).Statement[0].Condition)) == "StringEquals" &&
      startswith(jsondecode(trust).Statement[0].Condition.StringEquals["token.actions.githubusercontent.com:sub"], "repo:me@123/afisha@456:") &&
      jsondecode(trust).Statement[0].Condition.StringEquals["token.actions.githubusercontent.com:aud"] == "sts.amazonaws.com"
    ])
    error_message = "A role can be put on by a repository that is not ours."
  }

  assert {
    condition     = strcontains(aws_iam_role.ci_deploy.assume_role_policy, "repo:me@123/afisha@456:environment:prod\"")
    error_message = "Not only the environment `prod` can deploy: a branch of anybody with the right to push is enough."
  }
}

run "who_pushes_an_image_cannot_run_it" {
  command = apply

  assert {
    condition = alltrue([
      for s in jsondecode(aws_iam_role_policy.ci_push.policy).Statement : alltrue([for a in flatten([s.Action]) : startswith(a, "ecr:") && !strcontains(a, "Delete") && !strcontains(a, "*")])
    ])
    error_message = "The job that only copies an image can do something else."
  }

  assert {
    condition     = strcontains(aws_iam_role.ci_push.assume_role_policy, "repo:me@123/afisha@456:ref:refs/heads/main\"")
    error_message = "A branch that nobody has looked at could fill our registry."
  }
}

run "a_star_is_not_a_repository" {
  command = plan

  variables {
    github_repository = "repo:me/*"
  }

  expect_failures = [var.github_repository]
}
