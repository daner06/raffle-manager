variable "subscription_id" {
  description = "Azure subscription ID (from `az account show --query id -o tsv`)."
  type        = string
}

variable "environment" {
  description = "Environment label (e.g. dev, prod)."
  type        = string
  default     = "dev"
}

variable "location" {
  description = "Azure region (default UK South for the test)."
  type        = string
  default     = "uksouth"
}

variable "resource_prefix" {
  description = "Prepended to resource name stem (e.g. cd- → rg-cd-raffle-dev). Use empty string to omit."
  type        = string
  default     = "cd-"
}

variable "project_name" {
  description = "Short project prefix for resource names."
  type        = string
  default     = "raffle"
}

variable "db_password" {
  description = "Optional PostgreSQL admin password. Leave empty to auto-generate a strong password (recommended)."
  type        = string
  sensitive   = true
  default     = ""
}

variable "db_admin_username" {
  description = "PostgreSQL administrator login (not an email)."
  type        = string
  default     = "pgadmin"
}

variable "docker_image" {
  description = "Full container image ref (e.g. docker.io/myuser/raffle-api:latest). Empty = dockerhub_username/raffle-api:latest"
  type        = string
  default     = ""
}

variable "dockerhub_username" {
  description = "Docker Hub namespace for default image name and deploy.sh push target."
  type        = string
  default     = ""
}

variable "use_acr" {
  description = "If true, create Azure Container Registry (Basic) and expect image there. If false, use Docker Hub (public pull)."
  type        = bool
  default     = false
}
