# PostgreSQL that AWS looks after: the disk, the copies, the small updates. There is no way to its files,
# and nobody is `superuser`. About $0.022 an hour with the disk: the first thing here that is paid by the hour

# where it may stand: private subnets of two zones. AWS asks for two even for one instance
resource "aws_db_subnet_group" "main" {
  name       = "afisha"
  subnet_ids = local.base.private_subnet_ids
}

# the settings of the server (postgresql.conf). The default group cannot be edited,
# so we have our own from the first day: to change the group later means a restart
resource "aws_db_parameter_group" "main" {
  name   = "afisha-postgres17"
  family = "postgres17"

  # 1 is the default since version 15: a connection without TLS is refused. Written down on purpose
  # AWS keeps a value equal to the default as "pending-reboot". Without this line every plan
  # wants to change the group back to "immediate" and never says "No changes"
  parameter {
    apply_method = "pending-reboot"
    name         = "rds.force_ssl"
    value        = "1"
  }
}

# the password made in `base`: taken for one moment, kept nowhere
ephemeral "aws_ssm_parameter" "db_password" {
  arn = local.base.secret_arns["DB_PASSWORD"]
}

resource "aws_db_instance" "main" {
  identifier = "afisha"

  engine         = "postgres"
  engine_version = "17" # only the major one: AWS puts in the small updates by itself
  # an old major version is not switched off, it becomes paid. Better an error than a bill
  engine_lifecycle_support = "open-source-rds-extended-support-disabled"

  # these lines are the bill. The form in the console offers bigger ones
  instance_class    = "db.t4g.micro"
  multi_az          = false # true: a second instance in another zone, twice the price
  storage_type      = "gp3"
  allocated_storage = 20 # GB, the minimum
  storage_encrypted = true

  db_name             = "afisha"
  username            = "afisha"
  password_wo         = ephemeral.aws_ssm_parameter.db_password.value
  password_wo_version = local.base.secret_versions["DB_PASSWORD"]

  # nobody outside the network can even begin a conversation
  publicly_accessible    = false
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [local.base.security_group_ids["db"]]
  parameter_group_name   = aws_db_parameter_group.main.name

  # FOR A COURSE: `make down` must delete everything in one go. In a real project all four are the opposite
  backup_retention_period  = 1 # days; 7-35
  delete_automated_backups = true
  deletion_protection      = false # true
  skip_final_snapshot      = true  # false: a last copy before the end

  # where the first data come from. Empty: a new database. Read only at the birth of the instance:
  # a restore never repairs the old one, it makes another
  snapshot_identifier = var.db_snapshot

  copy_tags_to_snapshot = true # so that `make left` finds the copies
  apply_immediately     = true # do not wait for the night of maintenance

  # without this a name given to a living database would delete it with everything that is inside
  lifecycle {
    ignore_changes = [snapshot_identifier]
  }
}
