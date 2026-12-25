output "vpc_id" {
  description = "Everything that lives in the network asks for it"
  value       = aws_vpc.this.id
}

output "public_subnet_ids" {
  description = "For the load balancer and the tasks"
  value       = [for subnet in aws_subnet.public : subnet.id]
}

output "private_subnet_ids" {
  description = "For the database and the cache"
  value       = [for subnet in aws_subnet.private : subnet.id]
}
