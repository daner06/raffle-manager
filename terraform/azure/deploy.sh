#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# Build images, push to Docker Hub or ACR, apply Terraform, upload static site.
# Run from repo root: bash terraform/azure/deploy.sh
# Requires: az, docker, yarn, terraform; terraform.tfvars in terraform/azure/
# -----------------------------------------------------------------------------

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TF_DIR="${ROOT_DIR}/terraform/azure"

usage() {
  echo "Usage: $0 --subscription <SUBSCRIPTION_ID> [--use-acr]"
  echo "  --subscription   Azure subscription ID (required)"
  echo "  --use-acr        Use Azure Container Registry (default: Docker Hub)"
  exit 1
}

SUBSCRIPTION_ID=""
USE_ACR="false"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --subscription)
      SUBSCRIPTION_ID="${2:-}"
      shift 2
      ;;
    --use-acr)
      USE_ACR="true"
      shift
      ;;
    -h|--help)
      usage
      ;;
    *)
      echo "Unknown option: $1"
      usage
      ;;
  esac
done

if [[ -z "${SUBSCRIPTION_ID}" ]]; then
  echo "Error: --subscription is required."
  usage
fi

echo "==> Azure CLI login"
az login --only-show-errors

echo "==> Setting subscription ${SUBSCRIPTION_ID}"
az account set --subscription "${SUBSCRIPTION_ID}"

cd "${TF_DIR}"

if [[ ! -f terraform.tfvars ]]; then
  echo "Error: ${TF_DIR}/terraform.tfvars not found. Copy terraform.tfvars.example and fill in values."
  exit 1
fi

# Align with Terraform: tfvars can set use_acr; --use-acr forces ACR for this run.
if grep -qE '^\s*use_acr\s*=\s*true' terraform.tfvars 2>/dev/null; then
  USE_ACR="true"
fi

if [[ "${USE_ACR}" == "true" ]]; then
  export TF_VAR_use_acr=true
else
  export TF_VAR_use_acr=false
fi

terraform init -input=false

if [[ "${USE_ACR}" == "true" ]]; then
  echo "==> Terraform apply (ACR + shared dependencies so we can push the image)"
  terraform apply -input=false -auto-approve \
    -target=azurerm_resource_group.main \
    -target=random_string.suffix \
    -target=random_password.postgres_admin \
    -target=azurerm_user_assigned_identity.app \
    -target=azurerm_container_registry.main \
    -target=azurerm_role_assignment.acr_pull
fi

echo "==> Building FastAPI Docker image (linux/amd64 for Azure Container Apps)"
docker build --platform linux/amd64 -t raffle-api:local "${ROOT_DIR}/backend"

if [[ "${USE_ACR}" == "true" ]]; then
  ACR_LOGIN_SERVER="$(terraform output -raw acr_login_server)"
  if [[ -z "${ACR_LOGIN_SERVER}" ]]; then
    echo "Error: could not resolve ACR login server after partial apply."
    exit 1
  fi
  REMOTE_IMAGE="${ACR_LOGIN_SERVER}/raffle-api:latest"
  echo "==> Logging in to ACR and pushing ${REMOTE_IMAGE}"
  az acr login --name "$(echo "${ACR_LOGIN_SERVER}" | cut -d. -f1)"
  docker tag raffle-api:local "${REMOTE_IMAGE}"
  docker push "${REMOTE_IMAGE}"
else
  read -r -p "Docker Hub username: " DH_USER
  read -r -s -p "Docker Hub password or access token: " DH_PASS
  echo
  echo "${DH_PASS}" | docker login --username "${DH_USER}" --password-stdin
  REMOTE_IMAGE="${DH_USER}/raffle-api:latest"
  docker tag raffle-api:local "${REMOTE_IMAGE}"
  docker push "${REMOTE_IMAGE}"
fi

cd "${ROOT_DIR}/frontend"
yarn install --immutable 2>/dev/null || yarn install
cd "${TF_DIR}"

echo "==> Terraform plan / apply (full stack)"
terraform plan -out=tfplan
terraform apply -input=false -auto-approve tfplan
rm -f tfplan

API_ENDPOINT="$(terraform output -raw api_endpoint)"
FRONTEND_URL="$(terraform output -raw frontend_url)"
STORAGE_NAME="$(terraform output -raw storage_account_name)"
RESOURCE_GROUP="$(terraform output -raw resource_group_name)"

echo "==> Building React frontend with VITE_API_URL=${API_ENDPOINT}/api"
export VITE_API_URL="${API_ENDPOINT}/api"
(cd "${ROOT_DIR}/frontend" && yarn build)

echo "==> Uploading static site to Storage Account \$web"
# Account key avoids requiring "Storage Blob Data Contributor" on your user (--auth-mode login).
STORAGE_KEY="$(az storage account keys list -g "${RESOURCE_GROUP}" -n "${STORAGE_NAME}" --query '[0].value' -o tsv)"
az storage blob upload-batch \
  --account-name "${STORAGE_NAME}" \
  --account-key "${STORAGE_KEY}" \
  --destination "\$web" \
  --source "${ROOT_DIR}/frontend/dist" \
  --overwrite \
  --only-show-errors

echo ""
echo "Deployment complete."
echo "  API:       ${API_ENDPOINT}"
echo "  Frontend:  ${FRONTEND_URL}"
echo "  (Set VITE_API_URL to ${API_ENDPOINT}/api for future local builds.)"
