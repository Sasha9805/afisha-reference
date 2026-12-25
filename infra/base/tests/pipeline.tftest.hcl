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

run "who_deploys_gives_only_our_two_roles" {
  command = apply

  # iam:PassRole on `*` is how a small role becomes a big one: start a task with the role of an admin
  assert {
    condition = alltrue([
      for s in jsondecode(aws_iam_role_policy.ci_deploy.policy).Statement :
      s.Action != "iam:PassRole" || (toset(flatten([s.Resource])) == toset([aws_iam_role.execution.arn, aws_iam_role.task.arn]) && s.Condition.StringEquals["iam:PassedToService"] == "ecs-tasks.amazonaws.com")
    ])
    error_message = "The pipeline can start a task with a role that is not ours."
  }

  assert {
    condition = alltrue([
      for s in jsondecode(aws_iam_role_policy.ci_deploy.policy).Statement :
      !strcontains(jsonencode(s.Action), "*") && (jsonencode(s.Resource) != jsonencode("*") || s.Action == "ecs:DescribeTaskDefinition")
    ])
    error_message = "The role of the deploy opens more than the deploy needs."
  }
}

run "who_puts_the_page_cannot_touch_the_rest" {
  command = apply

  assert {
    condition = join(" ", sort(flatten([
      for s in jsondecode(aws_iam_role_policy.ci_web.policy).Statement : s.Action
    ]))) == "cloudfront:CreateInvalidation cloudfront:GetInvalidation s3:ListBucket s3:PutObject ssm:GetParameter"
    error_message = "The job of the page has a right that it does not need."
  }

  assert {
    condition     = strcontains(aws_iam_role.ci_web.assume_role_policy, "repo:me@123/afisha@456:environment:prod-web\"")
    error_message = "The page is put from its own environment."
  }
}

# everybody who can open a pull request is inside this role
run "a_pull_request_only_reads" {
  command = apply

  assert {
    condition = join(" ", sort(flatten([
      for s in jsondecode(aws_iam_role_policy.ci_plan.policy).Statement : s.Action
    ]))) == "ec2:DescribeManagedPrefixLists ec2:GetManagedPrefixListEntries s3:GetObject s3:ListBucket secretsmanager:GetRandomPassword"
    error_message = "The code of a pull request, which nobody has read, can do more than plan."
  }

  # `plans/` is what a person approves
  assert {
    condition     = !strcontains(aws_iam_role_policy.ci_plan.policy, "plans/") && strcontains(aws_iam_role_policy.ci_plan_main.policy, "plans/")
    error_message = "A pull request could change the approved plan and become an administrator."
  }

  assert {
    condition     = strcontains(aws_iam_role.ci_apply.assume_role_policy, "repo:me@123/afisha@456:environment:infra\"") && strcontains(aws_iam_role.ci_plan.assume_role_policy, "repo:me@123/afisha@456:pull_request\"")
    error_message = "The administrator is reached without the approval."
  }
}

run "a_star_is_not_a_repository" {
  command = plan

  variables {
    github_repository = "repo:me/*"
  }

  expect_failures = [var.github_repository]
}
