# A service: "one such task must always run". A task has died: another one starts. A new text: the new task
# starts first, passes the check of the load balancer, only then the old one leaves
resource "aws_ecs_service" "api" {
  name            = "api"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.api.arn
  launch_type     = "FARGATE"
  desired_count   = 1

  network_configuration {
    subnets          = local.base.public_subnet_ids
    security_groups  = [local.base.security_group_ids["api"]]
    assign_public_ip = true # the way out to ECR; the security group lets in only the load balancer
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "app"
    container_port   = 3000
  }

  # a quarter of a processor starts our application for 20-30 seconds. Without a pause
  # the load balancer says "sick", ECS kills the task, and so for ever
  health_check_grace_period_seconds = 90

  # never fewer than now, twice as many for a minute
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  propagate_tags = "SERVICE" # the tag Project on every task: `make left` sees it

  # the target group must already belong to a load balancer
  depends_on = [aws_lb_listener.http]
}
