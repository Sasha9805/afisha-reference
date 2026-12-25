output "state_bucket" {
  description = "Goes to infra/backend.hcl"
  value       = aws_s3_bucket.state.bucket
}
