# A monthly budget with alerts. Change the amount and recipients to suit.

variable "monthly_budget_inr" {
  description = "Monthly cost cap in INR — alerts fire at 60% and 90%"
  type        = number
  default     = 20000
}

variable "budget_alert_emails" {
  description = "Email list for budget alerts"
  type        = list(string)
  default     = []
}

# AWS Budgets is USD-only — convert roughly. Set a USD value or convert from INR here.
locals {
  budget_usd = ceil(var.monthly_budget_inr / 83)
}

resource "aws_budgets_budget" "monthly" {
  count       = length(var.budget_alert_emails) > 0 ? 1 : 0
  name        = "${local.name}-monthly"
  budget_type = "COST"
  limit_amount = tostring(local.budget_usd)
  limit_unit  = "USD"
  time_unit   = "MONTHLY"

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 60
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = var.budget_alert_emails
  }
  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 90
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = var.budget_alert_emails
  }
}
