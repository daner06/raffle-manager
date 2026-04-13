from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .routers import competitions, entries, upload

app = FastAPI(
    title="Raffle Manager API",
    version="1.0.0",
    description="Backend API for the Raffle Manager platform",
)

# ---------------------------------------------------------------------------
# CORS – public demo API (no cookie auth on API calls). allow_origins=["*"]
# requires allow_credentials=False. For a locked-down production API, set
# explicit origins via CORS_ORIGINS and allow_credentials=True instead.
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Static file serving for uploaded images
# ---------------------------------------------------------------------------
uploads_dir = Path(settings.upload_dir)
uploads_dir.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(competitions.router, prefix="/api")
app.include_router(entries.router, prefix="/api")
app.include_router(upload.router, prefix="/api")


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
