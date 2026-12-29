terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source = "hashicorp/aws"
      # >= 5.76 for aws_amplify_app.compute_role_arn (the SSR runtime role).
      version = "~> 5.76"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Local state on purpose: this is a review/prepare config. Before a real
  # `apply`, switch to an S3 backend (see README) so state is shared + locked.
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project     = "pyar"
      Environment = var.environment
      ManagedBy   = "terraform"
      Stack       = "amplify-serverless"
    }
  }
}

# us-east-1 is only needed for a CloudFront custom-domain ACM cert (optional).
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
  default_tags {
    tags = {
      Project     = "pyar"
      Environment = var.environment
      ManagedBy   = "terraform"
      Stack       = "amplify-serverless"
    }
  }
}
