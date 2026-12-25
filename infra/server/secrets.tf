# Nobody has to know these. AWS makes them up, Parameter Store keeps them, the server reads them at every deploy.
# `ephemeral` and `_wo`: they are neither in the state nor in a plan
locals {
  # a new value: version + 1. PostgreSQL remembers its first password in its volume: change it there too
  secrets = {
    DB_PASSWORD = { length = 40, version = 1 }
    JWT_SECRET  = { length = 64, version = 1 }
  }
}

ephemeral "aws_secretsmanager_random_password" "new" {
  for_each = local.secrets

  password_length     = each.value.length
  exclude_punctuation = true # they go into a file of the form NAME=value
}

resource "aws_ssm_parameter" "secret" {
  for_each = local.secrets

  name             = "/afisha/server/${each.key}"
  type             = "SecureString"
  value_wo         = ephemeral.aws_secretsmanager_random_password.new[each.key].random_password
  value_wo_version = each.value.version
}
