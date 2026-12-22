variable "aws_region" {
  description = "AWS region for the stack. Mumbai (ap-south-1) is best for India traffic."
  type        = string
  default     = "ap-south-1"
}

variable "environment" {
  description = "Environment label (prod, staging)"
  type        = string
  default     = "prod"
}

variable "project" {
  description = "Project name prefix"
  type        = string
  default     = "pyar"
}

variable "domain_name" {
  description = "Primary site domain (e.g. pyarthelabel.com)"
  type        = string
}

variable "subdomain_cdn" {
  description = "CloudFront media subdomain"
  type        = string
  default     = "cdn"
}

# ---------- Capacity dials — flex up/down to tune cost ----------

variable "aurora_min_capacity" {
  description = "Aurora Serverless v2 min ACU (0.5 = cheapest, scales to zero in v2+)"
  type        = number
  default     = 0.5
}

variable "aurora_max_capacity" {
  description = "Aurora Serverless v2 max ACU — a ceiling, you pay per-second only when used"
  type        = number
  default     = 2
}

variable "fargate_min_tasks" {
  description = "Minimum Fargate tasks (keep ≥1 unless using scheduled start/stop)"
  type        = number
  default     = 1
}

variable "fargate_max_tasks" {
  description = "Maximum Fargate tasks under CPU-based autoscaling"
  type        = number
  default     = 6
}

variable "fargate_cpu" {
  description = "Fargate task vCPU (256 = 0.25, 512 = 0.5, 1024 = 1 vCPU)"
  type        = number
  default     = 512
}

variable "fargate_memory" {
  description = "Fargate task memory (MB)"
  type        = number
  default     = 1024
}

variable "use_fargate_spot" {
  description = "Use Fargate Spot capacity provider (~70% cheaper, interruptible)"
  type        = bool
  default     = true
}

variable "container_image" {
  description = "ECR image URI (built via GitHub Actions)"
  type        = string
  default     = ""
}
