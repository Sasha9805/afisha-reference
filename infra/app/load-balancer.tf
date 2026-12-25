# The load balancer: one address outside, the tasks behind it come and go. About $0.03 an hour,
# and one more public address in each of its two zones
resource "aws_lb" "main" {
  name               = "afisha"
  load_balancer_type = "application" # understands HTTP; `network` passes bytes
  subnets            = local.base.public_subnet_ids
  security_groups    = [local.base.security_group_ids["alb"]]

  drop_invalid_header_fields = true
}

# who gets the requests. The service writes the addresses of its tasks here by itself
resource "aws_lb_target_group" "api" {
  name        = "afisha-api"
  vpc_id      = local.base.vpc_id
  target_type = "ip" # a task of Fargate is an address, not a server
  protocol    = "HTTP"
  port        = 3000

  # the question is asked every 10 seconds from each zone; two bad answers and nobody is sent there
  health_check {
    path                = "/health/ready"
    matcher             = "200"
    interval            = 10
    timeout             = 3
    healthy_threshold   = 2
    unhealthy_threshold = 2
  }

  # A task that leaves gets no new requests and has so many seconds to finish the old ones,
  # only then comes SIGTERM. Our longest request is 5 s (TimeoutInterceptor).
  # The default is 300: five minutes for every deploy
  deregistration_delay = 10
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  protocol          = "HTTP" # HTTPS needs a certificate, a certificate needs a domain
  port              = 80

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api.arn
  }
}
