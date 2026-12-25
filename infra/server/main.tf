# One server in place of ten services: what everybody did before containers in the cloud, and many do today.
# A stack of its own: it takes only the network of `base`. `make server` ... `make server-down`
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
