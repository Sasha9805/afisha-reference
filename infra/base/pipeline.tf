# GitHub Actions comes here without a key. GitHub signs a small paper for every job: «this is the repository X,
# the environment Y». AWS checks the signature and gives keys for an hour. There is nothing to steal from GitHub
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

locals {
  # A role for every kind of work. Who may put it on is the end of the `sub` in the paper of GitHub
  ci_jobs = {
    push   = "ref:refs/heads/main" # a job without an environment: then the branch stands there
    deploy = "environment:prod"
    web    = "environment:prod-web"

    # any branch, before anybody has read it: the smallest rights (pipeline-terraform.tf)
    plan      = "pull_request"
    plan-main = "ref:refs/heads/main"
    apply     = "environment:infra"
  }

  # Without the line about `sub` every repository on GitHub could put on our roles.
  # No stars: `repo:me/*` opens the door for a repository that does not exist yet
  trust_github = {
    for job, subject in local.ci_jobs : job => jsonencode({
      Version = "2012-10-17"
      Statement = [{
        Effect    = "Allow"
        Action    = "sts:AssumeRoleWithWebIdentity"
        Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
            "token.actions.githubusercontent.com:sub" = "${var.github_repository}:${subject}"
          }
        }
      }]
    })
  }
}

# What it may do: pipeline-deploy.tf
resource "aws_iam_role" "ci_deploy" {
  name               = "afisha-ci-deploy"
  assume_role_policy = local.trust_github["deploy"]
}
