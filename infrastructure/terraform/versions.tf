terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.60"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  backend "s3" {
    # Set these at `terraform init -backend-config=...`
    bucket         = "pyar-terraform-state"
    key            = "pyar/terraform.tfstate"
    region         = "ap-south-1"
    dynamodb_table = "pyar-terraform-lock"
    encrypt        = true
  }
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project     = "pyar"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}

provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
  default_tags {
    tags = {
      Project     = "pyar"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}
