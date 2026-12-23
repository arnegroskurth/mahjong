output "site_url" {
  description = "Public URL of the app."
  value       = "https://${var.domain_name}/"
}

output "aws_region" {
  description = "GitHub secret AWS_REGION."
  value       = var.aws_region
}

output "aws_role_arn" {
  description = "GitHub secret AWS_ROLE_ARN."
  value       = aws_iam_role.deploy.arn
}

output "s3_bucket" {
  description = "GitHub secret S3_BUCKET."
  value       = aws_s3_bucket.site.id
}

output "cloudfront_distribution_id" {
  description = "GitHub secret CLOUDFRONT_DISTRIBUTION_ID."
  value       = aws_cloudfront_distribution.site.id
}

output "cloudfront_domain_name" {
  description = "The distribution's own *.cloudfront.net hostname (target for a CNAME/ALIAS record)."
  value       = aws_cloudfront_distribution.site.domain_name
}

output "certificate_validation_records" {
  description = "DNS records that prove domain ownership to ACM. Create them at your DNS provider so the certificate can be issued."
  value = [
    for dvo in aws_acm_certificate.site.domain_validation_options : {
      name  = dvo.resource_record_name
      type  = dvo.resource_record_type
      value = dvo.resource_record_value
    }
  ]
}

output "dns_record_to_create" {
  description = "Record pointing the custom domain at CloudFront; create it at your DNS provider."
  value = {
    name  = var.domain_name
    type  = "CNAME (or ALIAS/ANAME/flattened CNAME for an apex domain)"
    value = aws_cloudfront_distribution.site.domain_name
  }
}
