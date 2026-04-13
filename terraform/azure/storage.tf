locals {
  frontend_storage_account_name = substr(
    lower(replace("st${local.name_prefix}${random_string.suffix.result}", "-", "")),
    0,
    24,
  )
}

resource "azurerm_storage_account" "frontend" {
  name                     = local.frontend_storage_account_name
  resource_group_name      = azurerm_resource_group.main.name
  location                 = var.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  access_tier              = "Hot"

  allow_nested_items_to_be_public = false
  min_tls_version                 = "TLS1_2"

  static_website {
    index_document     = "index.html"
    error_404_document = "index.html"
  }

  tags = local.tags
}
