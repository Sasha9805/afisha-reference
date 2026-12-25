# `app` reads these values from the state of this stack: a name here is a promise
output "vpc_id" {
  description = "The network"
  value       = module.network.vpc_id
}
