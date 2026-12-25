# Where the page lies: for infra/scripts/deploy-web.sh, here and in the pipeline
resource "aws_ssm_parameter" "web" {
  name = "/afisha/web"
  type = "String"

  value = jsonencode({
    bucket       = aws_s3_bucket.web.bucket
    distribution = aws_cloudfront_distribution.web.id
    url          = local.web_url
  })
}

# Another role than for the API: who has broken the build of the page cannot touch the database
resource "aws_iam_role" "ci_web" {
  name               = "afisha-ci-web"
  assume_role_policy = local.trust_github["web"]
}

resource "aws_iam_role_policy" "ci_web" {
  name = "put-the-page"
  role = aws_iam_role.ci_web.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "WhereToPut"
        Effect   = "Allow"
        Action   = "ssm:GetParameter"
        Resource = aws_ssm_parameter.web.arn
      },
      {
        Sid      = "WhatIsThere" # `sync` compares. This right is for the bucket itself, without /*
        Effect   = "Allow"
        Action   = "s3:ListBucket"
        Resource = aws_s3_bucket.web.arn
      },
      {
        Sid      = "PutFiles" # no Delete: old files stay for old tabs
        Effect   = "Allow"
        Action   = "s3:PutObject"
        Resource = "${aws_s3_bucket.web.arn}/*"
      },
      {
        Sid      = "ForgetTheOldPage"
        Effect   = "Allow"
        Action   = ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"]
        Resource = aws_cloudfront_distribution.web.arn
      },
    ]
  })
}
