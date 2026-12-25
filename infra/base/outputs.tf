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
