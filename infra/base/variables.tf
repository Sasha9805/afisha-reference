variable "region" {
  description = "Where everything lives"
  type        = string
  default     = "eu-central-1"
}

variable "alert_email" {
  description = "Who gets the letters about money. It is also in the state, in clear"
  type        = string

  validation {
    condition     = can(regex("^[^@ ]+@[^@ ]+$", var.alert_email))
    error_message = "An address like you@example.com is expected."
  }
}

variable "my_ip" {
  description = "Your own address, to look at the load balancer before there is CloudFront: curl https://checkip.amazonaws.com"
  type        = string
  default     = null

  validation {
    condition     = var.my_ip == null || can(cidrhost("${var.my_ip}/32", 0))
    error_message = "One IPv4 address without a mask is expected, like 203.0.113.7."
  }
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
