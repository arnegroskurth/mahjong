# ---------------------------------------------------------------------------
# Custom domain: ACM certificate (must live in us-east-1 for CloudFront).
# DNS is hosted outside AWS; the records to create are exposed as outputs.
# ---------------------------------------------------------------------------

resource "aws_acm_certificate" "site" {
  provider = aws.us_east_1

  domain_name       = var.domain_name
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# Waits until the certificate is issued, i.e. until the record from the
# certificate_validation_records output exists at the DNS provider.
resource "aws_acm_certificate_validation" "site" {
  provider = aws.us_east_1

  certificate_arn = aws_acm_certificate.site.arn

  timeouts {
    create = "2h"
  }
}
