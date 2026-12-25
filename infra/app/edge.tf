# CloudFront: the servers of AWS near people. We need one thing from it: HTTPS with a name of its own,
# https://<letters>.cloudfront.net, without a domain and for $0. It keeps nothing for us: the API answers itself
# Two ready sets of rules of AWS. Their numbers are the same in every account:
# https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-managed-cache-policies.html
locals {
  # what CloudFront keeps: nothing
  caching_disabled = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad"

  # what goes on to the API: every header, cookie and parameter. Without this rule
  # the API gets no Authorization, and everybody is 401
  all_viewer = "216adef6-5c7f-47e4-b989-5492eafa07d3"
}

resource "aws_cloudfront_distribution" "api" {
  comment     = "afisha API"
  enabled     = true
  price_class = "PriceClass_100" # Europe and North America: the cheapest set of places
  aliases     = local.own_name == null ? [] : [local.api_name]

  origin {
    origin_id   = "alb"
    domain_name = aws_lb.main.dns_name

    custom_origin_config {
      # from CloudFront to the load balancer the words go open: a certificate needs a domain of ours
      origin_protocol_policy = "http-only"
      http_port              = 80
      https_port             = 443 # required by the form, not used
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    target_origin_id = "alb"

    # `redirect-to-https` is for pages. A program that says its password by HTTP must fail at once
    viewer_protocol_policy = "https-only"

    allowed_methods = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods  = ["GET", "HEAD"]

    cache_policy_id          = local.caching_disabled
    origin_request_policy_id = local.all_viewer
    compress                 = false # works only together with the cache
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = local.own_name == null
    acm_certificate_arn            = try(local.own_name.certificate_arn, null)
    ssl_support_method             = local.own_name == null ? null : "sni-only" # the other way costs $600 a month
    minimum_protocol_version       = local.own_name == null ? null : "TLSv1.2_2021"
  }
}
