# ECR: the registry of images inside AWS. Tasks take the image from here, not from GHCR:
# the role of the task is the ticket, no password is kept anywhere
resource "aws_ecr_repository" "api" {
  name = "afisha-api"

  # a tag is written once. The same tag for another image is an error: tag by commit
  image_tag_mutability = "IMMUTABLE"

  # AWS looks for known holes in the packages of every new image, for free
  image_scanning_configuration {
    scan_on_push = true
  }

  # `terraform destroy` deletes the images too. For a course; a company keeps `false`
  force_delete = true
}

# $0.10 for a GB every month, for ever: old images must leave by themselves, within a day
resource "aws_ecr_lifecycle_policy" "api" {
  repository = aws_ecr_repository.api.name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "without a tag: after a day"
        selection = {
          tagStatus   = "untagged"
          countType   = "sinceImagePushed"
          countUnit   = "days"
          countNumber = 1
        }
        action = { type = "expire" }
      },
      {
        rulePriority = 2
        description  = "only the ten newest stay"
        selection = {
          # not "any": one build can be three records here (a list and what it points to), the tag is on one
          tagStatus      = "tagged"
          tagPatternList = ["*"]
          countType      = "imageCountMoreThan"
          countNumber    = 10
        }
        action = { type = "expire" }
      },
    ]
  })
}
