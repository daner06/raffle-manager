output "api_endpoint" {
  description = "HTTPS URL of the FastAPI Container App (ingress)."
  value       = "https://${azurerm_container_app.api.latest_revision_fqdn}"
}

output "frontend_url" {
  description = "Static website URL for the React build (Storage Account primary web endpoint)."
  value       = azurerm_storage_account.frontend.primary_web_endpoint
}

output "database_host" {
  description = "PostgreSQL Flexible Server FQDN."
  value       = azurerm_postgresql_flexible_server.main.fqdn
}

output "resource_group_name" {
  description = "Deployed resource group name (for teardown / inspection)."
  value       = azurerm_resource_group.main.name
}

output "container_app_name" {
  description = "Azure Container App name (for az containerapp update after pushing a new image)."
  value       = azurerm_container_app.api.name
}

output "storage_account_name" {
  description = "Storage account used for static website uploads (deploy.sh)."
  value       = azurerm_storage_account.frontend.name
}

output "acr_login_server" {
  description = "ACR login server when use_acr=true (empty otherwise); used by deploy.sh."
  value       = var.use_acr ? azurerm_container_registry.main[0].login_server : ""
}
