# `box` got a better name. Without this block Terraform would delete the old buckets
# and make new ones. It can go when every copy of the state has seen it
moved {
  from = aws_s3_bucket.box
  to   = aws_s3_bucket.store
}
