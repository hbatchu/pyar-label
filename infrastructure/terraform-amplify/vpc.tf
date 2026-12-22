# Minimal VPC: just enough for Aurora (RDS needs a subnet group across 2 AZs).
# No NAT, no private routing — Amplify SSR compute is AWS-managed (outside this
# VPC), so it reaches the database over Aurora's public TLS endpoint. Keeping the
# footprint tiny is what keeps idle cost near zero.

data "aws_availability_zones" "available" { state = "available" }

locals {
  name = "${var.project}-${var.environment}"
  azs  = slice(data.aws_availability_zones.available.names, 0, 2)
}

resource "aws_vpc" "main" {
  cidr_block           = "10.44.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = { Name = "${local.name}-amp-vpc" }
}

resource "aws_internet_gateway" "igw" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = "${local.name}-amp-igw" }
}

resource "aws_subnet" "public" {
  for_each                = toset(local.azs)
  vpc_id                  = aws_vpc.main.id
  cidr_block              = cidrsubnet(aws_vpc.main.cidr_block, 8, index(local.azs, each.key))
  availability_zone       = each.key
  map_public_ip_on_launch = true
  tags                    = { Name = "${local.name}-amp-pub-${each.key}" }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }
  tags = { Name = "${local.name}-amp-pub-rt" }
}

resource "aws_route_table_association" "public" {
  for_each       = aws_subnet.public
  subnet_id      = each.value.id
  route_table_id = aws_route_table.public.id
}

# Database security group.
# NOTE: Amplify's managed compute has no fixed egress IPs, so port 5432 is open
# to the internet — BUT the DB enforces TLS (rds.force_ssl=1, see rds.tf) and uses
# a 32-char random password stored in Secrets Manager. To tighten this later,
# move compute into the VPC (the OpenNext/Lambda option) or front the DB with
# PrivateLink, and replace this with an SG referencing the compute's SG.
resource "aws_security_group" "db" {
  name        = "${local.name}-amp-db-sg"
  description = "Aurora PG - public TLS access for Amplify SSR"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "PostgreSQL over TLS"
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
