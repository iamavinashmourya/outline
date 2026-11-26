variable "aws_region" {
  description = "AWS deployment region"
  type        = "string"
  default     = "us-east-1"
}

variable "environment" {
  description = "Deployment environment name"
  type        = "string"
  default     = "production"
}

variable "domain_name" {
  description = "Public domain name for the application"
  type        = "string"
  default     = "outline.example.com"
}
