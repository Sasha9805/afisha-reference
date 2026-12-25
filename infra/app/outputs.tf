# For infra/scripts: a script asks for a name, nothing is written twice
output "cluster" {
  description = "The name of the cluster"
  value       = aws_ecs_cluster.main.name
}

output "api_task" {
  description = "The family of the task definition: without a number ECS takes the newest revision"
  value       = module.api.family
}

output "api_url" {
  description = "The address of the API"
  value       = "https://${aws_cloudfront_distribution.api.domain_name}"
}

output "log_group" {
  description = "Where every container writes"
  value       = local.base.log_group
}

# A public subnet and a public address: without them a task cannot reach ECR and dies
# before the start with `CannotPullContainerError`. Why so: docs/network-exit.md
output "task_network" {
  description = "Where a task stands, in the form that `aws ecs run-task` expects"
  value = jsonencode({
    awsvpcConfiguration = {
      subnets        = local.base.public_subnet_ids
      securityGroups = [local.base.security_group_ids["api"]]
      assignPublicIp = "ENABLED"
    }
  })
}

output "db_address" {
  description = "The name of the database. From the internet it leads to a private address, that is to nothing"
  value       = aws_db_instance.main.address
}
