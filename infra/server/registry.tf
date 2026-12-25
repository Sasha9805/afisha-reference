# A registry of this stack, not of `base`: it goes away together with the server
resource "aws_ecr_repository" "this" {
  name                 = "afisha-server"
  image_tag_mutability = "IMMUTABLE"
  force_delete         = true
}
