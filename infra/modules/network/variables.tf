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

variable "zones" {
  description = "Availability zone -> its number in the addresses. A number is for ever: another one means a new subnet"
  type        = map(number)

  validation {
    condition     = length(var.zones) >= 2 && alltrue([for number in values(var.zones) : number >= 0 && number < 100])
    error_message = "Two zones or more (a load balancer and a database ask for two), numbers from 0 to 99."
  }
}
