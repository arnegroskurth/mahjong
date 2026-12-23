#!/usr/bin/env bash
# Copies the Terraform outputs into the GitHub repository secrets used by
# .github/workflows/deploy.yml. Run after `terraform apply`, from this directory.
# Requires the GitHub CLI, logged in (`gh auth login`).
set -euo pipefail
cd "$(dirname "$0")"

repo="${1:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"

for pair in \
  AWS_REGION:aws_region \
  AWS_ROLE_ARN:aws_role_arn \
  S3_BUCKET:s3_bucket \
  CLOUDFRONT_DISTRIBUTION_ID:cloudfront_distribution_id; do
  secret="${pair%%:*}"
  output="${pair#*:}"
  terraform output -raw "$output" | gh secret set "$secret" --repo "$repo"
  echo "Set $secret"
done
