# How many copies of the API there are is decided by the load, between two numbers.
# Both are 1 now: the code is not ready for a second copy, see docs/second-copy.md
resource "aws_appautoscaling_target" "api" {
  service_namespace  = "ecs"
  scalable_dimension = "ecs:service:DesiredCount"
  resource_id        = "service/${aws_ecs_cluster.main.name}/${module.api.service.name}"
  min_capacity       = var.api_copies.min
  max_capacity       = var.api_copies.max
}

# "Keep the processor near 60 percent": AWS counts the copies and makes two alarms by itself.
# It adds after three minutes above the number, and takes away after fifteen below it
resource "aws_appautoscaling_policy" "api_cpu" {
  name               = "cpu"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.api.service_namespace
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  resource_id        = aws_appautoscaling_target.api.resource_id

  target_tracking_scaling_policy_configuration {
    target_value = 60

    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }

    # the start of our application takes all the processor for half a minute: it is not a load
    scale_out_cooldown = 120
    scale_in_cooldown  = 300
  }
}
