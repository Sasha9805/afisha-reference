output "name_servers" {
  description = "Give these four to the seller of the name"
  value       = aws_route53_zone.this.name_servers
}

output "zone_id" {
  description = "Where other records go"
  value       = aws_route53_zone.this.zone_id
}

output "certificate_arn" {
  description = "Only when it is ready. Empty: CloudFront stays with its own name"
  value       = one(aws_acm_certificate_validation.this[*].certificate_arn)
}

output "mail_identity_arn" {
  description = "For the right to send letters from any address of the name"
  value       = aws_sesv2_email_identity.this.arn
}
