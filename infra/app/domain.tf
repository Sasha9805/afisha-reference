# api.<our name>, if there is one: see base/domain.tf
locals {
  # without a name `base` has no such output at all: Terraform does not keep an empty one
  own_name = try(local.base.own_name, null)
  api_name = local.own_name == null ? null : "api.${local.own_name.name}"
}

resource "aws_route53_record" "api" {
  count = local.own_name == null ? 0 : 1

  zone_id = local.own_name.zone_id
  name    = local.api_name
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.api.domain_name
    zone_id                = aws_cloudfront_distribution.api.hosted_zone_id
    evaluate_target_health = false
  }
}
