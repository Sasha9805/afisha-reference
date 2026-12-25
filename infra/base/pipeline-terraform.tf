# Three roles for Terraform. A plan runs the code of a pull request, which nobody has looked at yet:
# it gets the smallest one. An apply can do everything, so it waits for a person (environment `infra`)
locals {
  state = "arn:aws:s3:::afisha-tfstate-*" # the letters at the end are yours; the account is checked below

  # `plan -refresh=false` compares the code with the state and asks AWS almost nothing
  plan_rights = [
    {
      Sid      = "ReadTheState" # of `base` only. In the state of `app` there can be more than names
      Effect   = "Allow"
      Action   = "s3:GetObject"
      Resource = "${local.state}/base/terraform.tfstate"
      Condition = {
        StringEquals = { "aws:ResourceAccount" = data.aws_caller_identity.me.account_id }
      }
    },
    {
      Sid      = "FindTheState"
      Effect   = "Allow"
      Action   = "s3:ListBucket"
      Resource = local.state
      Condition = {
        StringEquals = { "aws:ResourceAccount" = data.aws_caller_identity.me.account_id }
      }
    },
    {
      Sid    = "WhatEveryPlanAsks" # the list of CloudFront, a random password that goes nowhere
      Effect = "Allow"
      Action = [
        "ec2:DescribeManagedPrefixLists",
        "ec2:GetManagedPrefixListEntries",
        "secretsmanager:GetRandomPassword",
      ]
      Resource = "*"
    },
  ]
}

resource "aws_iam_role" "ci_plan" {
  name               = "afisha-ci-plan"
  assume_role_policy = local.trust_github["plan"]
}

resource "aws_iam_role_policy" "ci_plan" {
  name = "plan"
  role = aws_iam_role.ci_plan.name

  policy = jsonencode({ Version = "2012-10-17", Statement = local.plan_rights })
}

# The same on `main`, and it may put the plan down. A role of its own: if a pull request could write there,
# it would change the plan that a person has just approved
resource "aws_iam_role" "ci_plan_main" {
  name               = "afisha-ci-plan-main"
  assume_role_policy = local.trust_github["plan-main"]
}

resource "aws_iam_role_policy" "ci_plan_main" {
  name = "plan-and-keep-it"
  role = aws_iam_role.ci_plan_main.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = concat(local.plan_rights, [{
      Sid      = "KeepThePlan"
      Effect   = "Allow"
      Action   = "s3:PutObject"
      Resource = "${local.state}/plans/*"
      Condition = {
        StringEquals = { "aws:ResourceAccount" = data.aws_caller_identity.me.account_id }
      }
    }])
  })
}

# An administrator: Terraform makes roles, and who makes roles can make any. No list would be honest here.
# The guard is the environment `infra`: only `main`, only after a person has said yes
resource "aws_iam_role" "ci_apply" {
  name               = "afisha-ci-apply"
  assume_role_policy = local.trust_github["apply"]
}

resource "aws_iam_role_policy_attachment" "ci_apply" {
  role       = aws_iam_role.ci_apply.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
}
