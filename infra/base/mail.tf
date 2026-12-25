# Letters go through SES. A new account is in the «sandbox»: 200 letters a day, one a second,
# and only TO addresses that have said yes. We have one address, and it is both the sender and the reader
resource "aws_sesv2_email_identity" "me" {
  # AWS sends a letter with a link there. Until somebody opens the link, every letter is refused
  email_identity = var.alert_email
}

# The second right of our code: to send letters from this address and from no other
resource "aws_iam_role_policy" "task_mail" {
  name = "mail"
  role = aws_iam_role.task.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "ses:SendEmail"
      Resource = concat([aws_sesv2_email_identity.me.arn], module.domain[*].mail_identity_arn)
    }]
  })
}
