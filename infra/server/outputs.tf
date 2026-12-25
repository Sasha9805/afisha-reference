output "instance_id" {
  description = "aws ssm start-session --region eu-central-1 --target <this>"
  value       = aws_instance.this.id
}
