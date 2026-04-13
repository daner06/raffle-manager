terraform {
  required_version = ">= 1.3"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.114"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

provider "azurerm" {
  subscription_id = var.subscription_id

  features {
    resource_group {
      prevent_deletion_if_contains_resources = false
    }
  }
}

data "azurerm_client_config" "current" {}

locals {
  tags = {
    Environment = var.environment
    CostCentre  = "demo-raffle"
    Project     = var.project_name
  }

  name_prefix = "${var.resource_prefix}${var.project_name}-${var.environment}"

  container_image_resolved = trimspace(var.docker_image) != "" ? trimspace(var.docker_image) : (
    var.use_acr ? "${azurerm_container_registry.main[0].login_server}/raffle-api:latest" : (
      trimspace(var.dockerhub_username) != "" ? "${trimspace(var.dockerhub_username)}/raffle-api:latest" : "raffle-api:latest"
    )
  )

  effective_db_password = trimspace(var.db_password) != "" ? var.db_password : random_password.postgres_admin.result

  database_url = format(
    "postgresql://%s:%s@%s:5432/raffle_manager?sslmode=require",
    var.db_admin_username,
    urlencode(local.effective_db_password),
    azurerm_postgresql_flexible_server.main.fqdn,
  )
}

resource "random_password" "postgres_admin" {
  length  = 32
  special = false
}

resource "random_string" "suffix" {
  length  = 4
  special = false
  upper   = false
}

resource "azurerm_user_assigned_identity" "app" {
  name                = "id-${local.name_prefix}-${random_string.suffix.result}"
  resource_group_name = azurerm_resource_group.main.name
  location            = var.location
  tags                = local.tags
}
