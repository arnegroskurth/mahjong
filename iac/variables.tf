variable "aws_region" {
  description = "AWS region for the S3 bucket (CloudFront itself is global)."
  type        = string
  default     = "eu-central-1"
}

variable "project_name" {
  description = "Name prefix for created resources."
  type        = string
  default     = "mahjong"
}

variable "bucket_name" {
  description = "Globally unique name of the S3 bucket holding the site files."
  type        = string
}

variable "github_repository" {
  description = "GitHub repository allowed to deploy, as \"owner/name\"."
  type        = string
}

variable "github_owner_id" {
  description = "Numeric ID of the repository owner (gh api repos/OWNER/REPO --jq .owner.id)."
  type        = number
}

variable "github_repository_id" {
  description = "Numeric ID of the repository (gh api repos/OWNER/REPO --jq .id)."
  type        = number
}

variable "github_branch" {
  description = "Branch whose workflow runs may deploy."
  type        = string
  default     = "main"
}

variable "domain_name" {
  description = "Custom domain for the app, e.g. \"mahjong.example.com\". DNS records are created at your DNS provider (see outputs)."
  type        = string

  validation {
    condition     = can(regex("^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,}$", var.domain_name))
    error_message = "domain_name must be a lowercase fully qualified domain name without protocol or trailing dot."
  }
}
