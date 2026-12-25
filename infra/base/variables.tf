variable "region" {
  description = "Where everything lives"
  type        = string
  default     = "eu-central-1"
}

variable "alert_email" {
  description = "Who gets the letters about money and about alarms. It is also in the state, in clear"
  type        = string

  validation {
    condition     = can(regex("^[^@ ]+@[^@ ]+$", var.alert_email))
    error_message = "An address like you@example.com is expected."
  }
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
