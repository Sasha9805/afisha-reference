# `app` reads these values from the state of this stack: a name here is a promise
output "vpc_id" {
  description = "The network"
  value       = module.network.vpc_id
}

output "public_subnet_ids" {
  description = "Subnets with a way to the internet: the load balancer, the tasks"
  value       = module.network.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Subnets without it: the database, the cache"
  value       = module.network.private_subnet_ids
}

output "security_group_ids" {
  description = "alb, api, db, cache -> the id of the group"
  value       = { for key, group in aws_security_group.this : key => group.id }
}

output "api_repository_url" {
  description = "Where the image of the API lies: <account>.dkr.ecr.<region>.amazonaws.com/afisha-api"
  value       = aws_ecr_repository.api.repository_url
}

output "log_group" {
  description = "Where every container writes"
  value       = aws_cloudwatch_log_group.prod.name
}

output "alerts_topic_arn" {
  description = "Alarms write here, letters go from here"
  value       = aws_sns_topic.alerts.arn
}

output "execution_role_arn" {
  description = "ECS starts a task with it"
  value       = aws_iam_role.execution.arn
}

output "task_role_arn" {
  description = "The code inside the container works with it"
  value       = aws_iam_role.task.arn
}

output "task_role_name" {
  description = "The same role, for those who add a right to it"
  value       = aws_iam_role.task.name
}

output "secret_arns" {
  description = "The variable of the container -> where its value lies. Names, not values"
  value       = { for name, secret in aws_ssm_parameter.secret : name => secret.arn }
}

output "secret_versions" {
  description = "Tells `app` that a value has changed, without the value"
  value       = { for name, secret in local.secrets : name => secret.version }
}

output "web_bucket" {
  description = "The files of the web page"
  value       = aws_s3_bucket.web.bucket
}

output "web_url" {
  description = "The address of the web page. It lives as long as `base`; the address of the API is new after every `make up`"
  value       = "https://${try(local.own_name.name, aws_cloudfront_distribution.web.domain_name)}"
}

output "covers_bucket" {
  description = "Where the API puts the covers"
  value       = aws_s3_bucket.covers.bucket
}

output "mail_from" {
  description = "Who the letters come from"
  value       = "Afisha <${local.own_name == null ? aws_sesv2_email_identity.me.email_identity : "no-reply@${local.own_name.name}"}>"
}

output "name_servers" {
  description = "Give these four to the seller of the name; empty: there is no name"
  value       = one(module.domain[*].name_servers)
}

output "own_name" {
  description = "The name, its zone and its certificate, for `app`. Empty: there is no name, or it is not ready"
  value       = local.own_name
}
