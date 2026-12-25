# the rules that come with tflint: unused variables, missing versions, old syntax
plugin "terraform" {
  enabled = true
  preset  = "recommended"
}

# knows AWS: for example, a class of a database that does not exist. `tflint --init` downloads it.
# Its rule about missing tags is off: it does not see `default_tags` inside a module. A test looks at the tag
plugin "aws" {
  enabled = true
  version = "0.50.0"
  source  = "github.com/terraform-linters/tflint-ruleset-aws"
}
