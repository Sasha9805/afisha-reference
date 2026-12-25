# in place of the state of `base`: nobody goes to the bucket. A new output of `base` is a new line here
mock_data "terraform_remote_state" {
  defaults = {
    outputs = {
      vpc_id             = "vpc-0123456789abcdef0"
      public_subnet_ids  = ["subnet-public-a", "subnet-public-b"]
      private_subnet_ids = ["subnet-private-a", "subnet-private-b"]
      security_group_ids = { alb = "sg-alb", api = "sg-api", db = "sg-db", cache = "sg-cache" }
      api_repository_url = "123456789012.dkr.ecr.eu-central-1.amazonaws.com/afisha-api"
      log_group          = "/afisha/prod"
      execution_role_arn = "arn:aws:iam::123456789012:role/afisha-execution"
      task_role_arn      = "arn:aws:iam::123456789012:role/afisha-task"
      alerts_topic_arn   = "arn:aws:sns:eu-central-1:123456789012:afisha-alerts"
      task_role_name     = "afisha-task"
      web_bucket         = "afisha-web-k7example"
      web_url            = "https://d111web.cloudfront.net"
      covers_bucket      = "afisha-covers-k7example"
      mail_from          = "Afisha <you@example.com>"
      own_name           = null
      secret_arns = {
        DB_PASSWORD = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/DB_PASSWORD"
        JWT_SECRET  = "arn:aws:ssm:eu-central-1:123456789012:parameter/afisha/prod/JWT_SECRET"
      }
      secret_versions = { DB_PASSWORD = 1, JWT_SECRET = 1 }
    }
  }
}
