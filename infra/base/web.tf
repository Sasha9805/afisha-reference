# The web page is a folder of files. S3 keeps them, CloudFront gives them out: https, a copy near people,
# 1 TB a month for $0. The bucket itself is closed: only our distribution may read it
resource "aws_s3_bucket" "web" {
  # S3 names are one for the whole world. Terraform adds random letters to this beginning
  bucket_prefix = "afisha-web-"

  # `terraform destroy` deletes the files too. They can be put back in a minute
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "web" {
  bucket = aws_s3_bucket.web.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# CloudFront signs every request to S3 with this ...
resource "aws_cloudfront_origin_access_control" "s3" {
  name                              = "afisha-s3"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# ... and S3 opens only to it. «CloudFront» alone is not enough: other people have CloudFront too
resource "aws_s3_bucket_policy" "web" {
  bucket = aws_s3_bucket.web.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.web.arn}/*"
      Condition = { StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.web.arn } }
    }]
  })

  depends_on = [aws_s3_bucket_public_access_block.web]
}

# /events/5 is a page inside the application, there is no such file: give index.html
resource "aws_cloudfront_function" "spa" {
  name    = "afisha-spa"
  runtime = "cloudfront-js-2.0"
  code    = file("${path.module}/spa.js")
}

# ready sets of rules of AWS, the same numbers in every account (see also app/edge.tf)
locals {
  # keeps a file as long as its Cache-Control says, a year at most, never less than a second
  caching_optimized = "658327ea-f89d-4fab-a63d-7e88639e58f6"

  # adds nosniff, HSTS and others to every answer
  security_headers = "67f7725c-6f97-4210-82d7-5512b31e9d03"
}

resource "aws_cloudfront_distribution" "web" {
  comment     = "afisha web"
  enabled     = true
  price_class = "PriceClass_100"
  aliases     = local.own_name == null ? [] : [local.own_name.name]

  origin {
    origin_id = "web"
    # the name with the region. The «website» address of a bucket works only for an open bucket
    domain_name              = aws_s3_bucket.web.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.s3.id
  }

  origin {
    origin_id                = "covers"
    domain_name              = aws_s3_bucket.covers.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.s3.id
  }

  # /covers/x.png is the file covers/x.png of the other bucket. No function here:
  # a lost picture must be an error, not a page
  ordered_cache_behavior {
    path_pattern           = "/covers/*"
    target_origin_id       = "covers"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]

    cache_policy_id            = local.caching_optimized
    response_headers_policy_id = local.security_headers
  }

  default_cache_behavior {
    target_origin_id       = "web"
    viewer_protocol_policy = "redirect-to-https" # a person may type the address without https
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true

    cache_policy_id            = local.caching_optimized
    response_headers_policy_id = local.security_headers

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.spa.arn
    }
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
