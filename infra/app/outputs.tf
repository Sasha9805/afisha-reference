output "vpc_id" {
  description = "The network of `base`: a proof that the two stacks see each other"
  value       = local.base.vpc_id
}
