# A name of our own. Not needed for anything: without `domain` there is nothing here, and all works
# with the names of CloudFront. How to do it in two steps: docs/domain.md
module "domain" {
  source = "../modules/domain"
  count  = var.domain == null ? 0 : 1

  name      = var.domain.name
  delegated = var.domain.delegated
}

locals {
  # null until the certificate is ready
  own_name = try(var.domain.delegated, false) ? {
    name            = var.domain.name
    zone_id         = module.domain[0].zone_id
    certificate_arn = module.domain[0].certificate_arn
  } : null

  web_url = "https://${try(local.own_name.name, aws_cloudfront_distribution.web.domain_name)}"
}

# An alias is a record of Route 53 only: it costs nothing and may stand at the name itself, a CNAME may not
resource "aws_route53_record" "web" {
  count = local.own_name == null ? 0 : 1

  zone_id = local.own_name.zone_id
  name    = local.own_name.name
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.web.domain_name
    zone_id                = aws_cloudfront_distribution.web.hosted_zone_id
    evaluate_target_health = false
  }
}
