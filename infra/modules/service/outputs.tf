output "family" {
  description = "The name of the task definition without a number"
  value       = aws_ecs_task_definition.this.family
}

output "service" {
  description = "The service as AWS knows it"
  value       = aws_ecs_service.this
}

output "task" {
  description = "The task definition; `container` is its text as an object"
  value       = merge(aws_ecs_task_definition.this, { container = jsondecode(aws_ecs_task_definition.this.container_definitions)[0] })
}
