# in place of the state of `base`: only what this stack takes from it
mock_data "terraform_remote_state" {
  defaults = {
    outputs = {
      vpc_id            = "vpc-0123456789abcdef0"
      public_subnet_ids = ["subnet-public-a", "subnet-public-b"]
    }
  }
}
