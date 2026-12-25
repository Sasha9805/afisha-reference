# A made-up answer is eight random letters. Some arguments want the form of an ARN, so here is one
mock_resource "aws_sns_topic" {
  defaults = {
    arn = "arn:aws:sns:eu-central-1:123456789012:afisha-alerts"
  }
}
