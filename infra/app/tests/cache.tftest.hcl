mock_provider "aws" {}

# in place of the state of `base`: nobody goes to the bucket
override_data {
  target = data.terraform_remote_state.base
  values = {
    outputs = {
      vpc_id             = "vpc-0123456789abcdef0"
      public_subnet_ids  = ["subnet-public-a", "subnet-public-b"]
      private_subnet_ids = ["subnet-private-a", "subnet-private-b"]
      security_group_ids = { alb = "sg-alb", api = "sg-api", db = "sg-db", cache = "sg-cache" }
      api_repository_url = "123456789012.dkr.ecr.eu-central-1.amazonaws.com/afisha-api"
      log_group          = "/afisha/prod"
      execution_role_arn = "arn:aws:iam::123456789012:role/afisha-execution"
      task_role_arn      = "arn:aws:iam::123456789012:role/afisha-task"
      secret_arns = {
        DB_PASSWORD = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/DB_PASSWORD"
        JWT_SECRET  = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/JWT_SECRET"
      }
      secret_versions = { DB_PASSWORD = 1, JWT_SECRET = 1 }
    }
  }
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
