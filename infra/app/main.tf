# app: what costs by the hour. `make down` removes all of it after every session
data "terraform_remote_state" "base" {
  backend = "s3"

  config = {
    bucket = var.state_bucket
    key    = "base/terraform.tfstate"
    region = var.region
  }
}

locals {
  base = data.terraform_remote_state.base.outputs
}
