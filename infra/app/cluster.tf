# A name that holds tasks and services together. With Fargate there is no server in it:
# an empty cluster costs nothing
resource "aws_ecs_cluster" "main" {
  name = "afisha"
}
