variable "region" {
  description = "Where everything lives"
  type        = string
  default     = "eu-central-1"
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
