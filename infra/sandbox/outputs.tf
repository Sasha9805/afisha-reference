output "bucket_names" {
  description = "Key -> the full name of the bucket"
  value       = { for key, bucket in aws_s3_bucket.box : key => bucket.bucket }
}
