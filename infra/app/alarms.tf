# Five questions about a live service. An alarm is a number, a border and an address for the letter
locals {
  alarms = {
    # answers 5xx of our code. No requests: no numbers, and this is good
    api-5xx = {
      about      = "The API answers with an error"
      metric     = ["AWS/ApplicationELB", "HTTPCode_Target_5XX_Count", "Sum"]
      dimensions = { LoadBalancer = aws_lb.main.arn_suffix, TargetGroup = aws_lb_target_group.api.arn_suffix }
      when       = ">= 5"
      minutes    = 5
      silence    = "notBreaching"
    }

    # nobody to answer. Here silence is bad: a load balancer without tasks says nothing
    api-down = {
      about      = "The load balancer has nobody to send a request to"
      metric     = ["AWS/ApplicationELB", "HealthyHostCount", "Maximum"]
      dimensions = { LoadBalancer = aws_lb.main.arn_suffix, TargetGroup = aws_lb_target_group.api.arn_suffix }
      when       = "< 1"
      minutes    = 3
      silence    = "breaching"
    }

    # The worker has no port, so we count its tasks. By the docs a service without running tasks
    # does not send 0, it sends nothing
    worker-down = {
      about      = "The worker does not run: letters and reminders wait"
      metric     = ["AWS/ECS", "LiveTaskCount", "Maximum"]
      dimensions = { ClusterName = aws_ecs_cluster.main.name, ServiceName = module.worker.service.name }
      when       = "< 1"
      minutes    = 5
      silence    = "breaching"
    }

    # what never reaches an answer: a failed job of the queue, a lost database
    log-errors = {
      about      = "There are lines with the level error in the log"
      metric     = ["Afisha", "LogErrors", "Sum"]
      dimensions = {}
      when       = ">= 5"
      minutes    = 5
      silence    = "notBreaching"
    }

    db-disk = {
      about      = "Less than 2 GB are left on the disk of the database"
      metric     = ["AWS/RDS", "FreeStorageSpace", "Minimum"]
      dimensions = { DBInstanceIdentifier = aws_db_instance.main.identifier }
      when       = "< 2000000000"
      minutes    = 15
      silence    = "breaching"
    }
  }

  operators = { "<" = "LessThanThreshold", ">=" = "GreaterThanOrEqualToThreshold" }
}

resource "aws_cloudwatch_metric_alarm" "this" {
  for_each = local.alarms

  alarm_name        = "afisha-${each.key}"
  alarm_description = each.value.about

  namespace   = each.value.metric[0]
  metric_name = each.value.metric[1]
  statistic   = each.value.metric[2]
  dimensions  = each.value.dimensions

  comparison_operator = local.operators[split(" ", each.value.when)[0]]
  threshold           = tonumber(split(" ", each.value.when)[1])
  period              = each.value.minutes * 60
  evaluation_periods  = 1
  treat_missing_data  = each.value.silence

  alarm_actions = [local.base.alerts_topic_arn]
  ok_actions    = [local.base.alerts_topic_arn] # the second letter: it is well again
}

# a line of the log becomes a number. It works only because the log is JSON
resource "aws_cloudwatch_log_metric_filter" "errors" {
  name           = "afisha-errors"
  log_group_name = local.base.log_group
  pattern        = "{ $.level = \"error\" || $.level = \"fatal\" }"

  metric_transformation {
    namespace = local.alarms["log-errors"].metric[0]
    name      = local.alarms["log-errors"].metric[1]
    value     = "1"
  }
}
