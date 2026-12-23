# Copy to terraform.tfvars and adjust.
github_repository = "arnegroskurth/mahjong"
github_branch     = "main"
# Numeric IDs used in GitHub's immutable OIDC subject claim:
#   gh api repos/OWNER/REPO --jq '"\(.owner.id) \(.id)"'
github_owner_id      = 5823621
github_repository_id = 1509227052
aws_region           = "eu-central-1"

# Globally unique S3 bucket name (required).
bucket_name = "de-arne-groskurth-mahjong"

# Custom domain (required). Create the DNS records shown in the
# certificate_validation_records and dns_record_to_create outputs at your
# DNS provider.
domain_name = "mahjong.arne-groskurth.de"
