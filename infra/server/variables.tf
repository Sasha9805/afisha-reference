variable "region" {
  description = "Where everything lives. The state bucket is there too"
  type        = string
  default     = "eu-central-1"
}

variable "state_bucket" {
  description = "The bucket with the state of `base`: the same name as in ../backend.hcl"
  type        = string
}

variable "my_ip" {
  description = "Your address in the internet (`curl https://checkip.amazonaws.com`): only it may open the API. Empty: nobody"
  type        = string
  default     = null

  validation {
    condition     = var.my_ip == null || (can(cidrhost("${var.my_ip}/32", 0)) && var.my_ip != "0.0.0.0")
    error_message = "One IPv4 address is expected, without /32: 203.0.113.7."
  }
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
