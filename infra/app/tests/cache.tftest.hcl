mock_provider "aws" {
  source = "./tests/mocks/aws"
}

# `terraform_remote_state` belongs to a provider too, it is built into Terraform
mock_provider "terraform" {
  source = "./tests/mocks/base"
}

variables {
  state_bucket = "afisha-tfstate-k7example"
  image_digest = "sha256:1111111111111111111111111111111111111111111111111111111111111111"
}

run "the_queue_does_not_lose_keys" {
  command = plan

  assert {
    condition     = { for p in aws_elasticache_parameter_group.main.parameter : p.name => p.value } == { maxmemory-policy = "noeviction" }
    error_message = "BullMQ needs `noeviction`: with the default a full memory throws keys away, and a job disappears."
  }
}

run "the_cache_is_closed_and_cheap" {
  command = plan

  assert {
    condition     = toset(aws_elasticache_subnet_group.main.subnet_ids) == toset(["subnet-private-a", "subnet-private-b"]) && aws_elasticache_replication_group.main.security_group_ids == toset(["sg-cache"])
    error_message = "The cache must stand in the private subnets and wear the group `cache`."
  }

  assert {
    condition     = aws_elasticache_replication_group.main.node_type == "cache.t4g.micro" && aws_elasticache_replication_group.main.num_cache_clusters == 1
    error_message = "This change costs money every hour. If it is meant, change the test in the same commit."
  }
}

run "both_sides_speak_tls" {
  command = apply

  assert {
    condition = aws_elasticache_replication_group.main.transit_encryption_enabled == contains(
      jsondecode(aws_ecs_task_definition.api.container_definitions)[0].environment, { name = "REDIS_TLS", value = "true" }
    )
    error_message = "One side speaks TLS, the other does not: the API will wait in silence."
  }
}
