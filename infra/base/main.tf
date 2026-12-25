# base: what costs cents and stays. The network now; later the registry of images,
# roles, buckets, the budget
module "network" {
  source = "../modules/network"

  name = "afisha"
  cidr = "10.20.0.0/16"
}
