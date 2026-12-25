# Values that nobody has to know. AWS makes them up, Parameter Store keeps them encrypted, ECS gives them
# to the container. They are not in git, not on the screen and NOT IN THE STATE
locals {
  # the name in the container. A new value: version + 1, `make base`, then start the tasks again
  secrets = {
    DB_PASSWORD = { length = 40, version = 1 }
    JWT_SECRET  = { length = 64, version = 1 }
  }
}

# `ephemeral`: lives while Terraform works and is written nowhere.
# Every plan gets another value; it is used only when the version below has changed
ephemeral "aws_secretsmanager_random_password" "new" {
  for_each = local.secrets

  password_length     = each.value.length
  exclude_punctuation = true # RDS does not take / @ " in a password
}

resource "aws_ssm_parameter" "secret" {
  for_each = local.secrets

  name = "/afisha/prod/${each.key}"
  type = "SecureString" # encrypted with the free key of AWS for this service

  # `_wo`, write-only: goes to AWS, never to the state. So Terraform cannot see that it has changed:
  # the version tells
  value_wo         = ephemeral.aws_secretsmanager_random_password.new[each.key].random_password
  value_wo_version = each.value.version
}
