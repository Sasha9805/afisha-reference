# Valkey: the free continuation of Redis, the same commands; the queue, the cache and the sockets do not
# see the difference. $0.0144 an hour, cheaper than Redis here. It cannot be stopped, only deleted
resource "aws_elasticache_subnet_group" "main" {
  name       = "afisha"
  subnet_ids = local.base.private_subnet_ids
}

resource "aws_elasticache_parameter_group" "main" {
  name   = "afisha-valkey8"
  family = "valkey8"

  # What to do when the memory is full. The default, volatile-lru, silently throws away keys that have
  # a term of life; a queue without its keys loses jobs. noeviction: an error, and we see it
  parameter {
    name  = "maxmemory-policy"
    value = "noeviction"
  }
}

# "A replication group" of one node: AWS makes Valkey only in this form
resource "aws_elasticache_replication_group" "main" {
  replication_group_id = "afisha"
  description          = "The queue and the cache"

  engine               = "valkey"
  engine_version       = "8.2"
  parameter_group_name = aws_elasticache_parameter_group.main.name

  # one node and no spare one: if it falls, letters that are not sent yet are lost
  node_type                  = "cache.t4g.micro"
  num_cache_clusters         = 1
  automatic_failover_enabled = false
  multi_az_enabled           = false
  snapshot_retention_limit   = 0

  subnet_group_name  = aws_elasticache_subnet_group.main.name
  security_group_ids = [local.base.security_group_ids["cache"]]

  # the client must have REDIS_TLS=true: a mismatch gives no error, both wait
  transit_encryption_enabled = true
  at_rest_encryption_enabled = true

  apply_immediately = true
}
