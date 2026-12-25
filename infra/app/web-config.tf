# The page asks its own site: «where is the API?» The address of the API is new after every `make up`,
# so Terraform writes the answer. `make down` takes it away.
# The other files of the site belong to infra/scripts/deploy-web.sh, this one does not
locals {
  web_config = jsonencode({ apiUrl = "https://${aws_cloudfront_distribution.api.domain_name}" })
}

resource "aws_s3_object" "web_config" {
  bucket        = local.base.web_bucket
  key           = "config.json"
  content       = local.web_config
  etag          = md5(local.web_config) # somebody has changed the file by hand: the plan shows it
  content_type  = "application/json"
  cache_control = "no-cache" # keep, but ask every time if it is still the same
}
