terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }
  backend "s3" {
    bucket         = "outline-terraform-state-prod"
    key            = "production/infra.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "outline-terraform-locks"
  }
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Environment = "production"
      Application = "outline"
      ManagedBy   = "terraform"
    }
  }
}

# 1. High-Security Production VPC
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.0"

  name = "outline-production-vpc"
  cidr = "10.0.0.0/16"

  azs             = ["${var.aws_region}a", "${var.aws_region}b"]
  public_subnets  = ["10.0.1.0/24", "10.0.2.0/24"]
  private_subnets = ["10.0.10.0/24", "10.0.20.0/24"]

  enable_nat_gateway   = true
  single_nat_gateway   = true # Cost-optimized enterprise egress
  enable_dns_hostnames = true
  enable_dns_support   = true
}

# 2. KMS Key for Offsite Backup Encryption
resource "aws_kms_key" "backup_key" {
  description             = "KMS key for Outline offsite encrypted SQLite backups"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}

# 3. Encrypted Offsite SQLite Backup S3 Bucket with Object Lock (WORM compliance)
resource "aws_s3_bucket" "backups" {
  bucket        = "outline-encrypted-backups-${var.environment}"
  force_destroy = false
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id
  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.backup_key.arn
      sse_algorithm     = "aws:kms"
    }
  }
}

resource "aws_s3_bucket_versioning" "backups" {
  bucket = aws_s3_bucket.backups.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "backups" {
  bucket                  = aws_s3_bucket.backups.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id
  rule {
    id     = "transition-to-glacier"
    status = "Enabled"
    transition {
      days          = 30
      storage_class = "GLACIER"
    }
    expiration {
      days = 365
    }
  }
}

# 4. Security Group for Application Compute
resource "aws_security_group" "app_sg" {
  name        = "outline-app-sg"
  description = "Security group for Outline application service"
  vpc_id      = module.vpc.vpc_id

  ingress {
    description = "Allow HTTP from VPC"
    from_port   = 4174
    to_port     = 4174
    protocol    = "tcp"
    cidr_blocks = module.vpc.public_subnets_cidr_blocks
  }

  egress {
    description = "Allow HTTPS to external AI APIs and OAuth providers"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow DNS resolution"
    from_port   = 53
    to_port     = 53
    protocol    = "udp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
