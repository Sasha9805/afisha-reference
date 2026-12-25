variable "region" {
  description = "Where everything lives"
  type        = string
  default     = "eu-central-1"
}

variable "suffix" {
  description = "Your own tail for the names of buckets: they must be free in the whole world"
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9]{4,12}$", var.suffix))
    error_message = "4 to 12 small letters and digits, for example the last digits of the account and your initials."
  }
}

variable "buckets" {
  description = "Buckets of the sandbox. The key is a part of the name"
  type = map(object({
    versioned = optional(bool, false)
  }))
  default = {
    drafts = {}
    notes  = { versioned = true }
  }
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
