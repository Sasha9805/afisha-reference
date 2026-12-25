variable "region" {
  description = "Where everything lives. The state bucket is there too"
  type        = string
  default     = "eu-central-1"
}

variable "state_bucket" {
  description = "The bucket with the state of `base`: the same name as in ../backend.hcl"
  type        = string
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
