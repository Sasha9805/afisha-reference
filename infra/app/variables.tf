variable "region" {
  description = "Where everything lives. The state bucket is there too"
  type        = string
  default     = "eu-central-1"
}

variable "state_bucket" {
  description = "The bucket with the state of `base`: the same name as in ../backend.hcl"
  type        = string
}

variable "image_digest" {
  description = "Which image runs: `sha256:...` from ECR. Not a tag: a digest is the image itself"
  type        = string

  validation {
    condition     = can(regex("^sha256:[0-9a-f]{64}$", var.image_digest))
    error_message = "A digest is expected: sha256: and 64 characters. A tag like `latest` is not accepted."
  }
}

variable "db_snapshot" {
  description = "The name of a snapshot (`make snapshots`): the new database starts with its data. Works only while there is no database"
  type        = string
  default     = null
}

variable "api_copies" {
  description = "How many copies of the API there may be. More than one: read docs/second-copy.md first"
  type        = object({ min = number, max = number })
  default     = { min = 1, max = 1 }

  # every copy is money, and every copy takes ten connections of a small database
  validation {
    condition     = var.api_copies.min >= 1 && var.api_copies.min <= var.api_copies.max && var.api_copies.max <= 4
    error_message = "1 <= min <= max <= 4 is expected."
  }
}

variable "cors_origins" {
  description = "More web pages that may call the API, like http://localhost:5173. Our own is already there, a native app needs nothing"
  type        = list(string)
  default     = []

  validation {
    condition     = alltrue([for o in var.cors_origins : can(regex("^https?://[^/*]+$", o))])
    error_message = "An origin is `https://name` or `http://localhost:8081`: no path, no slash at the end, no star."
  }
}

variable "shell" {
  description = "true: `aws ecs execute-command` works for the tasks of the API started after it (`make deploy`). For an evening"
  type        = bool
  default     = false
}

variable "offline" {
  description = "Plan without an AWS account: dummy keys, no questions to AWS"
  type        = bool
  default     = false
}
