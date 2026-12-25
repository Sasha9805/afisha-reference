# The image of a disk to start from: Amazon Linux 2023. AWS writes the number of the newest one here
data "aws_ssm_parameter" "amazon_linux" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

resource "aws_instance" "this" {
  ami           = data.aws_ssm_parameter.amazon_linux.insecure_value
  instance_type = "t3.small" # 2 GB of memory: PostgreSQL, Redis and two copies of Node do not fit into 1 GB

  subnet_id                   = local.base.public_subnet_ids[0]
  associate_public_ip_address = true # $0.005 an hour; without it there is no way to Docker Hub
  vpc_security_group_ids      = [aws_security_group.server.id]
  iam_instance_profile        = aws_iam_instance_profile.server.name

  # the server asks this address who it is and gets keys of its role. Version 2 wants a token first,
  # and one step is the limit: a container is the second step, so code in it cannot take the keys
  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    volume_type = "gp3"
    volume_size = 20 # GB; paid also while the server is stopped
    encrypted   = true
  }

  # runs once, at the first start. Everybody on the server can read it: no secrets here
  user_data                   = file("${path.module}/first-start.sh")
  user_data_replace_on_change = true # another text means another server, the data on the disk are lost

  tags        = { Name = "afisha-server" }
  volume_tags = { Name = "afisha-server", Project = "afisha" } # default_tags do not reach a disk

  # a new Amazon Linux comes every two weeks. Without `ami` here it would replace the server with its data.
  # A stopped server has no public address, the provider reads that as "false" and also wants a new server,
  # so the second name keeps `make server` quiet while the server is stopped
  lifecycle {
    ignore_changes = [ami, associate_public_ip_address]
  }
}

# There is no SSH here, and no rule for it. Systems Manager works the other way round,
# a program on the server goes out to AWS and waits for commands
resource "aws_security_group" "server" {
  name        = "afisha-server"
  description = "One server with everything on it"
  vpc_id      = local.base.vpc_id
}

# there is no certificate here, so passwords go as open text: only from one address, only to try
resource "aws_vpc_security_group_ingress_rule" "me" {
  count = var.my_ip == null ? 0 : 1

  security_group_id = aws_security_group.server.id
  description       = "my computer"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
  cidr_ipv4         = "${var.my_ip}/32"
}

resource "aws_vpc_security_group_egress_rule" "https" {
  security_group_id = aws_security_group.server.id
  description       = "packages, images, Systems Manager"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  cidr_ipv4         = "0.0.0.0/0"
}
