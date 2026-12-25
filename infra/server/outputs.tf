output "instance_id" {
  description = "aws ssm start-session --region eu-central-1 --target <this>"
  value       = aws_instance.this.id
}

output "repository_url" {
  description = "Where the image for this server goes"
  value       = aws_ecr_repository.this.repository_url
}

output "url" {
  description = "Plain HTTP and only from `my_ip`. The address is new after every stop of the server"
  value       = "http://${aws_instance.this.public_ip}"
}
