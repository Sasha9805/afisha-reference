locals {
  tags = {
    Project = "afisha"
    Stack   = "sandbox"
  }

  # one place where the name is made
  names = { for key, bucket in var.buckets : key => "afisha-sandbox-${key}-${var.suffix}" }
}

# one block, a bucket for every key: aws_s3_bucket.store["drafts"], aws_s3_bucket.store["notes"]
resource "aws_s3_bucket" "store" {
  for_each = var.buckets

  bucket = local.names[each.key]
}

# only where it was asked for
resource "aws_s3_bucket_versioning" "box" {
  for_each = { for key, bucket in var.buckets : key => bucket if bucket.versioned }

  bucket = aws_s3_bucket.store[each.key].id

  versioning_configuration {
    status = "Enabled"
  }
}

# a data source reads, it creates nothing. This one does not even ask AWS:
# it makes the JSON of a policy
data "aws_iam_policy_document" "only_https" {
  for_each = var.buckets

  statement {
    sid       = "OnlyHttps"
    effect    = "Deny"
    actions   = ["s3:*"]
    resources = ["arn:aws:s3:::${local.names[each.key]}", "arn:aws:s3:::${local.names[each.key]}/*"]

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }
}

resource "aws_s3_bucket_policy" "box" {
  for_each = var.buckets

  bucket = aws_s3_bucket.store[each.key].id
  policy = data.aws_iam_policy_document.only_https[each.key].json
}
