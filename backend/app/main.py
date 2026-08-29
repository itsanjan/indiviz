import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.routers import admin, assets, dashboards, diagrams, readings, tags, uploads, ws
from app.services.manager import data_source_manager

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await data_source_manager.start_all()
    yield
    await data_source_manager.stop_all()


app = FastAPI(title="Indiviz API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(assets.router)
app.include_router(tags.router)
app.include_router(readings.router)
app.include_router(dashboards.router)
app.include_router(diagrams.router)
app.include_router(uploads.router)
app.include_router(ws.router)
app.include_router(admin.router)

app.mount("/uploads", StaticFiles(directory=settings.upload_dir, check_dir=False), name="uploads")


@app.get("/api/health")
async def health():
    return {"status": "ok"}
