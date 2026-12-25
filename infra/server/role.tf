# What the server itself may do. A program on it gets keys of this role without asking anybody
resource "aws_iam_role" "server" {
  name = "afisha-server"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "ec2.amazonaws.com" }
    }]
  })
}

# EC2 does not take a role itself, only this envelope with a role inside
resource "aws_iam_instance_profile" "server" {
  name = "afisha-server"
  role = aws_iam_role.server.name
}

# the shell without SSH
resource "aws_iam_role_policy_attachment" "systems_manager" {
  role       = aws_iam_role.server.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

# The ready policy above lets the server read EVERY parameter of the account, our secrets for Fargate too.
# A Deny is stronger than any Allow
resource "aws_iam_role_policy" "not_the_secrets_of_others" {
  name = "not-the-secrets-of-others"
  role = aws_iam_role.server.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect      = "Deny"
      Action      = ["ssm:GetParameter", "ssm:GetParameters"]
      NotResource = "arn:aws:ssm:*:*:parameter/afisha/server/*"
    }]
  })
}

# to take our image, and no other
resource "aws_iam_role_policy" "take_the_image" {
  name = "take-the-image"
  role = aws_iam_role.server.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = ["ecr:BatchCheckLayerAvailability", "ecr:GetDownloadUrlForLayer", "ecr:BatchGetImage"]
        Resource = aws_ecr_repository.this.arn
      },
    ]
  })
}
