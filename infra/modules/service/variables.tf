variable "name" {
  description = "api, worker: the name of the service, of its log stream, the end of the name of the task definition"
  type        = string
}

variable "image" {
  description = "<registry>/<name>@sha256:..."
  type        = string
}

variable "command" {
  description = "Another command in place of the one inside the image, a list of words"
  type        = list(string)
  default     = null
}

variable "environment" {
  description = "Variables that everybody may see"
  type        = map(string)
}

variable "secret_arns" {
  description = "The name of a variable -> the parameter where its value lies"
  type        = map(string)
}

variable "load_balancer" {
  description = "Who sends requests here and to which port. Empty: nobody, a container without a port"
  type        = object({ target_group_arn = string, port = number })
  default     = null
}

variable "health_command" {
  description = "How to learn that a container without a port is alive: a line of a shell, 0 means yes"
  type        = string
  default     = null

  # nobody would notice that such a service is dead
  validation {
    condition     = var.load_balancer != null || var.health_command != null
    error_message = "A service without a load balancer needs `health_command`."
  }
}

variable "never_two" {
  description = "true: a deploy stops the old task first. For work that must not go in two places at once"
  type        = bool
  default     = false
}

variable "shell" {
  description = "Lets `aws ecs execute-command` in. The files of the container become writable"
  type        = bool
  default     = false
}

variable "cluster_id" {
  description = "Where the service lives"
  type        = string
}

variable "subnet_ids" {
  description = "Public subnets: a task takes its image from the internet side"
  type        = list(string)
}

variable "security_group_ids" {
  description = "Who may talk to the task"
  type        = list(string)
}

variable "execution_role_arn" {
  description = "The role that starts the task"
  type        = string
}

variable "task_role_arn" {
  description = "The role of our code"
  type        = string
}

variable "log_group" {
  description = "Where the container writes"
  type        = string
}

variable "region" {
  description = "Where the log group is"
  type        = string
}
