output "vpc_id" {
  description = "Identifier of the production VPC"
  value       = module.vpc.vpc_id
}

output "backup_bucket_name" {
  description = "Name of the offsite encrypted S3 backup bucket"
  value       = aws_s3_bucket.backups.id
}

output "backup_kms_key_arn" {
  description = "ARN of the KMS encryption key for backups"
  value       = aws_kms_key.backup_key.arn
}

output "app_security_group_id" {
  description = "Security Group ID for the application compute"
  value       = aws_security_group.app_sg.id
}
