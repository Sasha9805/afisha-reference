mock_provider "aws" {
  source = "./tests/mocks/aws"
}

variables {
  alert_email       = "you@example.com"
  github_repository = "repo:me@123/afisha@456"
}

run "the_question_goes_to_our_log" {
  command = plan

  assert {
    condition     = contains(aws_cloudwatch_query_definition.one_request.log_group_names, aws_cloudwatch_log_group.prod.name)
    error_message = "The saved query looks into another log."
  }

  assert {
    condition     = strcontains(aws_cloudwatch_query_definition.one_request.query_string, "requestId")
    error_message = "The field of our log is called requestId."
  }
}
