# The bucket where the other stacks keep their state. Applied once, by hand.
# This stack cannot keep its own state there: the bucket does not exist yet.
# So its state is a file next to this one
resource "aws_s3_bucket" "state" {
  bucket = "afisha-tfstate-${var.suffix}"

  # a plan that deletes this bucket is an error. To remove it for real, delete these lines first
  lifecycle {
    prevent_destroy = true
  }
}

# every write keeps the version before it: the way back after a broken state
resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id

  versioning_configuration {
    status = "Enabled"
  }
}

# ... but not for ever
resource "aws_s3_bucket_lifecycle_configuration" "state" {
  bucket = aws_s3_bucket.state.id

  rule {
    id     = "old-versions"
    status = "Enabled"

    filter {}

    noncurrent_version_expiration {
      noncurrent_days = 90
    }
  }

  depends_on = [aws_s3_bucket_versioning.state]
}

# AWS encrypts new objects by itself today. Written down, so that a change is seen in a plan
resource "aws_s3_bucket_server_side_encryption_configuration" "state" {
  bucket = aws_s3_bucket.state.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# there are passwords in a state: no policy and no ACL can open this bucket
resource "aws_s3_bucket_public_access_block" "state" {
  bucket = aws_s3_bucket.state.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
