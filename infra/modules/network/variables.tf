variable "name" {
  description = "The beginning of every name"
  type        = string
}

variable "cidr" {
  description = "Addresses of the whole network. A /16: later it is cut into subnets"
  type        = string

  validation {
    condition     = can(cidrhost(var.cidr, 0)) && endswith(var.cidr, "/16")
    error_message = "A network like 10.20.0.0/16 is expected."
  }
}
