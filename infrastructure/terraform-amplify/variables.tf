variable "aws_region" {
  description = "AWS region. Mumbai (ap-south-1) is best for India traffic."
  type        = string
  default     = "ap-south-1"
}

variable "environment" {
  description = "Environment label (prod, staging)."
  type        = string
  default     = "prod"
}

variable "project" {
  description = "Project name prefix."
  type        = string
  default     = "pyar"
}

# ---------- Optional custom domain ----------
# Leave empty to run entirely on the free *.amplifyapp.com URL (HTTPS included).
variable "domain_name" {
  description = "Custom domain, e.g. pyarthelabel.com. Empty = use the free Amplify domain."
  type        = string
  default     = ""
}

# ---------- Amplify source ----------
# Amplify SSR (WEB_COMPUTE) builds from a connected Git repo. Fill these in when
# you are ready to deploy; the repo must exist and the token needs admin:repo_hook.
variable "github_repository" {
  description = "HTTPS Git URL Amplify builds from, e.g. https://github.com/you/pyar-label. Empty = create the app for manual connect later."
  type        = string
  default     = ""
}

variable "github_access_token" {
  description = "GitHub personal access token for Amplify to connect the repo (sensitive)."
  type        = string
  default     = ""
  sensitive   = true
}

variable "amplify_branch" {
  description = "Git branch Amplify auto-builds."
  type        = string
  default     = "main"
}

# ---------- Aurora Serverless v2 capacity (scale-to-zero) ----------
variable "aurora_min_capacity" {
  description = "Minimum ACU. 0 enables auto-pause (database costs ~₹0 when idle)."
  type        = number
  default     = 0
}

variable "aurora_max_capacity" {
  description = "Maximum ACU ceiling — you pay per-second only while the DB is active."
  type        = number
  default     = 1
}

variable "aurora_seconds_until_auto_pause" {
  description = "Idle seconds before Aurora pauses to 0 ACU (300–86400)."
  type        = number
  default     = 300
}

# ---------- Budget guardrail ----------
variable "monthly_budget_usd" {
  description = "Monthly cost cap in USD — alerts at 60% (actual) and 90% (forecast)."
  type        = number
  default     = 20
}

variable "budget_alert_emails" {
  description = "Emails for budget alerts. Empty = no budget resource created."
  type        = list(string)
  default     = []
}
