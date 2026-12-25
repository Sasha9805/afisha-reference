# Where the alarms of `app` are heard. It is here and not in `app`: AWS sends a letter with a link
# «confirm the subscription», and after every `make up` there would be a new one
resource "aws_sns_topic" "alerts" {
  name = "afisha-alerts"
}

resource "aws_sns_topic_subscription" "mail" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email # silent until the link in the letter is opened
}

# a ready question to the log: CloudWatch -> Logs Insights -> Saved queries. A question is paid by the size
# of the log it reads, $0.0063 for a GB or so: for us nothing
resource "aws_cloudwatch_query_definition" "one_request" {
  name            = "afisha/one request"
  log_group_names = [aws_cloudwatch_log_group.prod.name]

  # the number is in the header X-Request-Id of every answer and in the body of every error
  query_string = <<-EOT
    fields @timestamp, @logStream, level, context, message
    | filter requestId = "put the number here"
    | sort @timestamp asc
  EOT
}
