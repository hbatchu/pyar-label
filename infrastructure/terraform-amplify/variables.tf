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

# ---------- Transactional email (AWS SES) ----------
# These are the names the app actually reads (apps/web/src/lib/email.ts, otp.ts).
# Not secrets — addresses on your own domain. The sender must be a verified SES
# identity, and the SES account out of the sandbox, before email/OTP will send.
variable "ses_from_email" {
  description = "Verified SES sender for transactional email and OTP, e.g. \"Pyar <no-reply@pyarethniclabel.in>\"."
  type        = string
  default     = "Pyar <no-reply@pyarethniclabel.in>"
}

variable "ses_support_email" {
  description = "Support / reply-to address shown in emails."
  type        = string
  default     = "support@pyarethniclabel.in"
}

variable "project" {
  description = "Project name prefix."
  type        = string
  default     = "pyar"
}

# ---------- Optional custom domain ----------
# Leave empty to run entirely on the free *.amplifyapp.com URL (HTTPS included).
variable "domain_name" {
  description = "Custom domain, e.g. pyarethniclabel.in. Empty = use the free Amplify domain."
  type        = string
  default     = "pyarethniclabel.in"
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
