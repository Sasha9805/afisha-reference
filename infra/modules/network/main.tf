resource "aws_vpc" "this" {
  cidr_block = var.cidr

  # the database gets a name, not only an address: the network must answer to names
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = { Name = var.name }
}
