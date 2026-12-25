locals {
  # A public subnet and a public address: without them a task cannot reach ECR and dies
  # before the start with `CannotPullContainerError`. Why so: docs/network-exit.md
  task_network = {
    awsvpcConfiguration = {
      subnets        = local.base.public_subnet_ids
      securityGroups = [local.base.security_group_ids["api"]]
      assignPublicIp = "ENABLED"
    }
  }
}

# What a deploy must know, in one place that needs no Terraform: the pipeline has neither the state
# nor the right to read it (all passwords of the outputs lie there in clear)
resource "aws_ssm_parameter" "deploy" {
  name = "/afisha/deploy"
  type = "String" # nothing secret

  value = jsonencode({
    cluster      = aws_ecs_cluster.main.name
    api_task     = module.api.family
    log_group    = local.base.log_group
    api_url      = local.api_url
    task_network = local.task_network
  })
}
