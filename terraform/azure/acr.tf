locals {
  acr_name = substr(lower(replace("acr${local.name_prefix}${random_string.suffix.result}", "-", "")), 0, 50)
}

resource "azurerm_container_registry" "main" {
  count = var.use_acr ? 1 : 0

  name                = local.acr_name
  resource_group_name = azurerm_resource_group.main.name
  location            = var.location
  sku                 = "Basic"
  admin_enabled       = false

  tags = local.tags
}

resource "azurerm_role_assignment" "acr_pull" {
  count = var.use_acr ? 1 : 0

  scope                = azurerm_container_registry.main[0].id
  role_definition_name = "AcrPull"
  principal_id         = azurerm_user_assigned_identity.app.principal_id
}
