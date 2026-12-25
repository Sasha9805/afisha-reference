# no AWS here: the answers of the provider are made up, only our own values are real
mock_provider "aws" {}

variables {
  suffix = "k7example"
}

run "the_state_is_never_public" {
  command = plan

  assert {
    condition = alltrue([
      aws_s3_bucket_public_access_block.state.block_public_acls,
      aws_s3_bucket_public_access_block.state.block_public_policy,
      aws_s3_bucket_public_access_block.state.ignore_public_acls,
      aws_s3_bucket_public_access_block.state.restrict_public_buckets,
    ])
    error_message = "There are passwords in a state. All four locks must be closed."
  }
}

run "an_old_state_can_be_brought_back" {
  command = plan

  assert {
    condition     = aws_s3_bucket_versioning.state.versioning_configuration[0].status == "Enabled"
    error_message = "Without versions a broken state is the end."
  }
}
