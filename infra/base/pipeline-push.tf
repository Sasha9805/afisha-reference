# To put an image into our registry. No right to run it: whoever takes over this job changes nothing for people
resource "aws_iam_role" "ci_push" {
  name               = "afisha-ci-push"
  assume_role_policy = local.trust_github["push"]
}

resource "aws_iam_role_policy" "ci_push" {
  name = "push-our-image"
  role = aws_iam_role.ci_push.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "LogInToEcr"
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Sid    = "PutOurImage"
        Effect = "Allow"
        Action = [
          "ecr:DescribeRepositories",
          "ecr:ListImages",
          "ecr:BatchCheckLayerAvailability",
          "ecr:InitiateLayerUpload",
          "ecr:UploadLayerPart",
          "ecr:CompleteLayerUpload",
          "ecr:PutImage",
          "ecr:BatchGetImage",          # to look at what has been put
          "ecr:GetDownloadUrlForLayer", # imagetools reads a layer back after the copy (seen in real AWS)
        ]
        Resource = aws_ecr_repository.api.arn
      },
    ]
  })
}
