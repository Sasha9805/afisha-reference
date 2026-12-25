# The address book of the name. Making a zone does not make it work: the seller of the name
# must write down its four name servers (output `name_servers`)
resource "aws_route53_zone" "this" {
  name = var.name
}

# One certificate for the page and for the API. CloudFront takes certificates only from us-east-1
resource "aws_acm_certificate" "this" {
  region = "us-east-1"

  domain_name               = var.name
  subject_alternative_names = ["api.${var.name}"]
  validation_method         = "DNS"

  # a new one first: the old one cannot be deleted while CloudFront uses it
  lifecycle {
    create_before_destroy = true
  }
}

# AWS asks: «is the name yours? Then write this line into its zone». The lines stay: AWS looks at them every year
resource "aws_route53_record" "certificate" {
  for_each = {
    for answer in aws_acm_certificate.this.domain_validation_options : answer.domain_name => answer
  }

  zone_id = aws_route53_zone.this.zone_id
  name    = each.value.resource_record_name
  type    = each.value.resource_record_type
  records = [each.value.resource_record_value]
  ttl     = 300
}

# This one makes nothing, it waits until the certificate is ready. Before the seller knows
# our name servers it would wait for 75 minutes and fail, so it has a switch
resource "aws_acm_certificate_validation" "this" {
  count = var.delegated ? 1 : 0

  region                  = "us-east-1"
  certificate_arn         = aws_acm_certificate.this.arn
  validation_record_fqdns = [for record in aws_route53_record.certificate : record.fqdn]
}

# Letters from the name. SES signs each one (DKIM), the mail server of the reader finds the key in our zone
resource "aws_sesv2_email_identity" "this" {
  email_identity = var.name
}

resource "aws_route53_record" "dkim" {
  count = 3 # SES always gives three

  zone_id = aws_route53_zone.this.zone_id
  name    = "${aws_sesv2_email_identity.this.dkim_signing_attributes[0].tokens[count.index]}._domainkey.${var.name}"
  type    = "CNAME"
  records = ["${aws_sesv2_email_identity.this.dkim_signing_attributes[0].tokens[count.index]}.dkim.amazonses.com"]
  ttl     = 300
}

# What to do with a letter without our signature. `none`: only look. Later: quarantine, then reject
resource "aws_route53_record" "dmarc" {
  zone_id = aws_route53_zone.this.zone_id
  name    = "_dmarc.${var.name}"
  type    = "TXT"
  records = ["v=DMARC1; p=none"]
  ttl     = 300
}
