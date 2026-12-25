# The covers of the events. A bucket of their own: `make web` and the pipeline write into the bucket of the page,
# the API writes here, and nobody can spoil what belongs to the other
resource "aws_s3_bucket" "covers" {
  bucket_prefix = "afisha-covers-"

  # a study account: `terraform destroy` of this folder must leave nothing.
  # Where the pictures of real people lie, this line must not exist
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "covers" {
  bucket = aws_s3_bucket.covers.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# people get the pictures from the same distribution as the page: /covers/... (see web.tf)
resource "aws_s3_bucket_policy" "covers" {
  bucket = aws_s3_bucket.covers.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.covers.arn}/covers/*"
      Condition = { StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.web.arn } }
    }]
  })

  depends_on = [aws_s3_bucket_public_access_block.covers]
}

# The first right of our code: to put a cover and to delete one. It never reads them, so there is no Get
resource "aws_iam_role_policy" "task_covers" {
  name = "covers"
  role = aws_iam_role.task.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["s3:PutObject", "s3:DeleteObject"]
      Resource = "${aws_s3_bucket.covers.arn}/covers/*"
    }]
  })
}
