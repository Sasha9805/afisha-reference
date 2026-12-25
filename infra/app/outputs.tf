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
  value       = local.api_url
}

output "log_group" {
  description = "Where every container writes"
  value       = local.base.log_group
}

output "task_network" {
  description = "Where a task stands, in the form that `aws ecs run-task` expects"
  value       = jsonencode(local.task_network)
}

output "db_address" {
  description = "The name of the database. From the internet it leads to a private address, that is to nothing"
  value       = aws_db_instance.main.address
}
