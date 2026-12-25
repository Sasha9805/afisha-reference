# the first resource: a bucket. It costs nothing while it is empty.
# The name of a bucket must be free in the whole world, so AWS adds a random tail
resource "aws_s3_bucket" "first" {
  bucket_prefix = "afisha-sandbox-"
}
