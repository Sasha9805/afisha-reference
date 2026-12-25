# The real provider, but offline: a mock knows nothing about `default_tags`.
# There is no `provider` block here on purpose: it would replace ours, and the test would test itself
variables {
  offline     = true
  alert_email = "you@example.com"
}

run "everything_has_the_project_tag" {
  command = plan

  # only the budget: the rest of the stack asks AWS (the list of CloudFront, new passwords)
  plan_options {
    target = [aws_budgets_budget.monthly]
  }

  # one resource is enough: the tag comes from the provider, and the provider is one for all
  assert {
    condition     = aws_budgets_budget.monthly.tags_all["Project"] == "afisha"
    error_message = "`make left` finds only what has the tag Project = afisha. Look at default_tags."
  }
}

run "the_budget_warns_before_the_limit" {
  command = plan

  # only the budget: the rest of the stack asks AWS (the list of CloudFront, new passwords)
  plan_options {
    target = [aws_budgets_budget.monthly]
  }

  assert {
    condition     = anytrue([for n in aws_budgets_budget.monthly.notification : n.notification_type == "ACTUAL" && n.threshold < 100])
    error_message = "A letter at 100% comes when the money is already spent."
  }
}
