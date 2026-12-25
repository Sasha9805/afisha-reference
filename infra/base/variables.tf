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

variable "github_repository" {
  description = "How GitHub calls this repository in its signed paper: repo:<user>@<number>/<name>@<number>"
  type        = string

  validation {
    condition     = can(regex("^repo:[^/:*]+/[^/:*]+$", var.github_repository))
    error_message = "Something like repo:me@123/afisha@456 is expected, without stars. infra/README.md says where to see it."
  }
}

variable "domain" {
  description = "A name of our own, not required. `delegated`: the seller of the name already knows our name servers"
  type        = object({ name = string, delegated = bool })
  default     = null

  validation {
    condition     = var.domain == null || can(regex("^[a-z0-9-]+(\\.[a-z0-9-]+)+$", var.domain.name))
    error_message = "Only the name is expected: afisha.example, without https:// and without a slash."
  }
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
