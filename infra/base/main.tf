# base: what costs cents and stays. The network now; later the registry of images,
# roles, buckets. The budget is in budget.tf
module "network" {
  source = "../modules/network"

  name = "afisha"
  cidr = "10.20.0.0/16"

  zones = {
    "${var.region}a" = 0
    "${var.region}b" = 1
  }
}
