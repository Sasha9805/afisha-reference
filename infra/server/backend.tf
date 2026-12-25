# The name of the bucket comes from ../backend.hcl: variables are not allowed here
terraform {
  backend "s3" {
    key          = "server/terraform.tfstate"
    region       = "eu-central-1"
    encrypt      = true
    use_lockfile = true # a file <key>.tflock while somebody works; no DynamoDB table
  }
}
