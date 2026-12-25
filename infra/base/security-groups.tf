# Who may talk to whom. A group is named in the rules of another group, addresses are not:
# a task gets a new address every time, its group stays the same
locals {
  security_groups = {
    alb   = "The load balancer"
    api   = "Tasks of the API and of the worker"
    db    = "PostgreSQL"
    cache = "Valkey"
  }

  # who may come in. All rules are in one table: the test looks at every line of it,
  # but it cannot see a rule written as a separate resource
  ingress = merge(
    {
      alb_from_cloudfront = { group = "alb", port = 80, source = "cloudfront" }
      api_from_alb        = { group = "api", port = 3000, source = "alb" }
      db_from_api         = { group = "db", port = 5432, source = "api" }
      cache_from_api      = { group = "cache", port = 6379, source = "api" }
    },
    # for the days before CloudFront: one address, only to the load balancer
    { for ip in var.my_ip[*] : "alb_from_me" => { group = "alb", port = 80, source = "${ip}/32" } },
  )

  # who may begin a conversation. An answer needs no rule. `db` and `cache` never begin
  egress = {
    alb_to_api      = { group = "alb", port = 3000, target = "api" }
    api_to_db       = { group = "api", port = 5432, target = "db" }
    api_to_cache    = { group = "api", port = 6379, target = "cache" }
    api_to_internet = { group = "api", port = 443, target = "internet" } # ECR, SES, logs, secrets
  }
}

# the addresses of CloudFront: AWS keeps this list, we only take its id
data "aws_ec2_managed_prefix_list" "cloudfront" {
  name = "com.amazonaws.global.cloudfront.origin-facing"
}

resource "aws_security_group" "this" {
  for_each = local.security_groups

  name        = "afisha-${each.key}"
  description = each.value # cannot be changed later: a new text means a new group
  vpc_id      = module.network.vpc_id

  # no `ingress` and `egress` blocks here: together with the resources below they fight each other
}

resource "aws_vpc_security_group_ingress_rule" "this" {
  for_each = local.ingress

  security_group_id = aws_security_group.this[each.value.group].id
  description       = each.key
  ip_protocol       = "tcp"
  from_port         = each.value.port
  to_port           = each.value.port

  # a source is the list of CloudFront, an address with a mask, or the name of a group
  prefix_list_id               = each.value.source == "cloudfront" ? data.aws_ec2_managed_prefix_list.cloudfront.id : null
  cidr_ipv4                    = strcontains(each.value.source, "/") ? each.value.source : null
  referenced_security_group_id = contains(keys(local.security_groups), each.value.source) ? aws_security_group.this[each.value.source].id : null
}

resource "aws_vpc_security_group_egress_rule" "this" {
  for_each = local.egress

  security_group_id = aws_security_group.this[each.value.group].id
  description       = each.key
  ip_protocol       = "tcp"
  from_port         = each.value.port
  to_port           = each.value.port

  cidr_ipv4                    = each.value.target == "internet" ? "0.0.0.0/0" : null
  referenced_security_group_id = each.value.target == "internet" ? null : aws_security_group.this[each.value.target].id
}
