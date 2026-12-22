# SES — verify domain for sending transactional emails. DKIM + SPF.

resource "aws_ses_domain_identity" "pyar" {
  domain = var.domain_name
}

resource "aws_ses_domain_dkim" "pyar" {
  domain = aws_ses_domain_identity.pyar.domain
}

resource "aws_ses_email_identity" "support" {
  email = "support@${var.domain_name}"
}

resource "aws_ses_configuration_set" "main" {
  name                       = "${local.name}-ses"
  reputation_metrics_enabled = true
}

output "ses_dkim_tokens" { value = aws_ses_domain_dkim.pyar.dkim_tokens }
