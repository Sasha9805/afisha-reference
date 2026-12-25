provider "aws" {
  region = var.region

  # goes to every resource by itself: nobody can forget it
  default_tags {
    tags = local.tags
  }

  # `-var offline=true`: a plan without an account. Nothing is asked from AWS,
  # and nothing can be created with such a key
  access_key                  = var.offline ? "offline" : null
  secret_key                  = var.offline ? "offline" : null
  skip_credentials_validation = var.offline
  skip_requesting_account_id  = var.offline
  skip_metadata_api_check     = var.offline
}
