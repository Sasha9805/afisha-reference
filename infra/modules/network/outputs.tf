output "vpc_id" {
  description = "Everything that lives in the network asks for it"
  value       = aws_vpc.this.id
}
