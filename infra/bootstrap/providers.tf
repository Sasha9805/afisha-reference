provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project = "afisha"
      Stack   = "bootstrap"
    }
  }

  # `-var offline=true`: a plan without an account
  access_key                  = var.offline ? "offline" : null
  secret_key                  = var.offline ? "offline" : null
  skip_credentials_validation = var.offline
  skip_requesting_account_id  = var.offline
  skip_metadata_api_check     = var.offline
}
