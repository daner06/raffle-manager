# Raffle Manager

Monorepo for a raffle / competition management platform: a **React + TypeScript** frontend (Vite) and a **FastAPI** backend with PostgreSQL.

## Prerequisites

- [Node.js](https://nodejs.org/) and [Yarn](https://yarnpkg.com/)
- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/) (recommended for the backend and database)

## Backend (Docker Compose)

From the **repository root**, start PostgreSQL and the API:

```bash
docker compose up -d
```

- **API:** [http://localhost:8000](http://localhost:8000)
- **Interactive docs (Swagger):** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Health check:** [http://localhost:8000/health](http://localhost:8000/health)

REST routes are mounted under `/api` (for example `GET http://localhost:8000/api/competitions`).

The API container runs **Alembic migrations** on startup, then starts Uvicorn. Uploaded images are stored in a Docker volume (`backend_uploads`).

### Useful commands

```bash
# View logs
docker compose logs -f api

# Stop containers (keeps database data in volumes)
docker compose down

# Stop and remove volumes (fresh database next time)
docker compose down -v

# Rebuild after code or Dockerfile changes
docker compose build api && docker compose up -d
```

### Updating after you change code

**Backend (`backend/`):** rebuild the image and recreate the API container so it runs your latest code:

```bash
docker compose up -d --build api
```

That is equivalent to `docker compose build api` followed by `docker compose up -d` for the `api` service. Use `docker compose build --no-cache api` if you suspect a stale layer (rare).

**Frontend (`frontend/`):** not part of Compose. Restart or refresh the Vite dev server (`yarn dev` in `frontend/` or from the repo root with Yarn workspaces). No Docker rebuild needed for local UI work.

**Database migrations:** new Alembic revisions under `backend/alembic/versions/` run automatically when the API container starts (`alembic upgrade head` in the entrypoint). If a migration fails, check `docker compose logs api`.

### Environment

Compose sets `DATABASE_URL` for the API to reach Postgres on the `db` service. For **local development without Docker**, copy `backend/.env.example` to `backend/.env` and point `DATABASE_URL` at your Postgres instance (see below).

## Backend (local Python, without Docker)

Requires Python 3.11+, a running PostgreSQL server, and dependencies from `backend/requirements.txt`.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

## Frontend

From the **repository root**:

```bash
yarn install
yarn dev
```

The Vite dev server defaults to [http://localhost:5173](http://localhost:5173). The backend enables CORS for that origin so the React app can call the API.

## Project layout

```
├── frontend/     # React + Vite + TypeScript
├── backend/      # FastAPI, SQLAlchemy, Alembic
└── docker-compose.yml
```

## Azure Deployment (Free Tier)

This stack is aimed at a **technical test or demo** on Azure with **near-zero** spend: burstable PostgreSQL (B1ms), Container Apps **scale-to-zero**, Storage static website (no CDN / Front Door), and optional **Docker Hub** instead of Azure Container Registry.

### Prerequisites

- An Azure subscription (e.g. **free trial** or credits); the [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli) installed and signed in (`az login`).
- [Docker](https://docs.docker.com/get-docker/) for building the API image.
- [Terraform](https://developer.hashicorp.com/terraform/install) (>= 1.3).
- [Yarn](https://yarnpkg.com/) for the frontend build.
- A **Docker Hub** account if you use `use_acr = false` (default): the deploy script pushes a public image `youruser/raffle-api:latest`.

### Configuration

1. Copy `terraform/azure/terraform.tfvars.example` to `terraform/azure/terraform.tfvars`.
2. Set `subscription_id` to your subscription GUID (`az account show --query id -o tsv`).
3. Set `dockerhub_username` to your Docker Hub namespace (when not using ACR).
4. Optionally set `db_password`; if left empty, Terraform generates a strong password for the Postgres admin.
5. Optional: `resource_prefix` (default `cd-`) so resources are named like `rg-cd-raffle-dev` instead of `rg-raffle-dev`.

The deploy script builds the API image for **`linux/amd64`** (needed when your Docker host is Apple Silicon, and required by Azure Container Apps for this image).

### Deploy

From the **repository root**:

```bash
chmod +x terraform/azure/deploy.sh
./terraform/azure/deploy.sh --subscription "$(az account show --query id -o tsv)"
```

For **Azure Container Registry** instead of Docker Hub:

```bash
./terraform/azure/deploy.sh --subscription "$(az account show --query id -o tsv)" --use-acr
```

Ensure `use_acr = true` in `terraform.tfvars` when using ACR. The script applies Terraform in stages when needed, builds and pushes the API image, runs a full `terraform plan` / `apply`, builds the frontend with `VITE_API_URL` pointing at the deployed API, uploads `frontend/dist` to the Storage Account `$web` container, then prints the API and static site URLs.

The API container runs **`alembic upgrade head`** on startup via `backend/docker-entrypoint.sh`, then Uvicorn on port 8000.

To **rebuild and upload only the frontend** (after fixing UI code, without re-running Terraform):

**From the repo root**, keep the shell in the root for every step. If you run `cd frontend && yarn build` **without** a subshell, your current directory becomes `frontend/`, and then `terraform -chdir=terraform/azure` looks for `frontend/terraform/azure` (which does not exist). Use parentheses so the `cd` only applies inside a subshell:

```bash
# Run from raffle-manager/ (repo root)
export VITE_API_URL="$(terraform -chdir=terraform/azure output -raw api_endpoint)/api"
(cd frontend && yarn build)
SA="$(terraform -chdir=terraform/azure output -raw storage_account_name)"
RG="$(terraform -chdir=terraform/azure output -raw resource_group_name)"
KEY="$(az storage account keys list -g "$RG" -n "$SA" --query '[0].value' -o tsv)"
az storage blob upload-batch \
  --account-name "$SA" \
  --account-key "$KEY" \
  --destination '$web' \
  --source frontend/dist \
  --overwrite
```

Using the storage **account key** avoids needing the “Storage Blob Data Contributor” role that `--auth-mode login` requires for blob uploads.

**From `terraform/azure/`** (one `..` is enough to reach the repo root):

```bash
cd terraform/azure
export VITE_API_URL="$(terraform output -raw api_endpoint)/api"
cd ../frontend && yarn build
cd ../terraform/azure
SA="$(terraform output -raw storage_account_name)"
RG="$(terraform output -raw resource_group_name)"
KEY="$(az storage account keys list -g "$RG" -n "$SA" --query '[0].value' -o tsv)"
az storage blob upload-batch \
  --account-name "$SA" \
  --account-key "$KEY" \
  --destination '$web' \
  --source ../frontend/dist \
  --overwrite
```

### Push a new API image (Docker Hub) and restart the Container App

After `docker build` / `docker push`, Azure may still run an old revision if the tag is still `:latest`. Pull the new image by updating the app (from the **repo root**):

```bash
az containerapp update \
  --name "$(terraform -chdir=terraform/azure output -raw container_app_name)" \
  --resource-group "$(terraform -chdir=terraform/azure output -raw resource_group_name)" \
  --image YOUR_DOCKERHUB_USER/raffle-api:latest
```

Replace `YOUR_DOCKERHUB_USER` with your namespace (e.g. `daner06`). `az` requires **both** `--name` and `--resource-group`; `terraform output -raw -json` is not valid (use `-raw` with a single output name, e.g. `output -raw container_app_name`).

### Estimated cost

While eligible **free-tier / promotional** credits apply and with **minimal** usage, expect roughly **£0–5/month** (often **£0** during trials). **Log Analytics**, **Container Apps Environment**, and **PostgreSQL Flexible Server** can incur charges once promos end—check the [Azure pricing calculator](https://azure.microsoft.com/en-gb/pricing/calculator/) for your region (`uksouth` by default). Scale-to-zero reduces compute when idle; **cold starts** of about **10–20 seconds** are normal after idle.

### Tear down

From `terraform/azure/`:

```bash
terraform destroy
```

Or delete the resource group named in the `resource_group_name` output if you prefer the portal.

### Notes

- The static site uses the Storage **HTTPS** endpoint; the API uses **HTTPS** on the Container App ingress. There is **no** Azure Front Door, Application Gateway, or CDN in this module to avoid extra cost.
- The Container App uses a **user-assigned managed identity** for ACR pull (when `use_acr = true`) and is registered as an **Entra ID administrator** on PostgreSQL for future passwordless flows; the app still uses **`DATABASE_URL`** from a Container App **secret** (encrypted at rest), not plain environment variables.
