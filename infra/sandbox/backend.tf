# The state is in the bucket of `bootstrap`. Variables are not allowed here,
# so the name of the bucket comes from ../backend.hcl
terraform {
  backend "s3" {
    key          = "sandbox/terraform.tfstate"
    region       = "eu-central-1"
    encrypt      = true
    use_lockfile = true # a file <key>.tflock while somebody works; no DynamoDB table
  }
}
