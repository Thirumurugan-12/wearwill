from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic_settings import BaseSettings, SettingsConfigDict

from .youcam import SkinAnalysisResult, VirtualTryOnResult, YouCamClient, YouCamError


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    youcam_api_key: str | None = None
    demo_mode: bool = True
    frontend_origins: str = "http://localhost:3000"
    youcam_api_base_url: str = "https://yce-api-01.makeupar.com"


settings = Settings()
app = FastAPI(title="WearWell API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.frontend_origins.split(",")],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/health")
async def health() -> dict[str, str | bool]:
    return {"status": "ok", "demo_mode": settings.demo_mode}


@app.post("/api/skin-analysis")
async def skin_analysis(photo: Annotated[UploadFile, File()]) -> dict:
    allowed_content_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    if photo.content_type not in allowed_content_types:
        raise HTTPException(status_code=400, detail="Please upload a JPG, PNG, or WEBP selfie.")
    image_bytes = await photo.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="The uploaded photo is empty.")
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Please upload an image smaller than 10 MB.")
    if settings.demo_mode:
        return {
            "mode": "demo",
            "summary": "Your visual snapshot is ready for styling.",
            "context_tags": ["confidence-first styling"],
        }
    if not settings.youcam_api_key:
        raise HTTPException(status_code=503, detail="YouCam API key is not configured.")
    try:
        result: SkinAnalysisResult = await YouCamClient(
            settings.youcam_api_key, settings.youcam_api_base_url
        ).analyse_skin(photo.filename or "wearwell-selfie.jpg", photo.content_type, image_bytes)
    except YouCamError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {"mode": "live", **result.__dict__}


@app.post("/api/virtual-try-on")
async def virtual_try_on(
    selfie: Annotated[UploadFile, File()],
    garment: Annotated[UploadFile, File()],
    garment_category: Annotated[str, Form()] = "upper_body",
) -> dict:
    allowed_content_types = {"image/jpeg", "image/jpg", "image/png"}
    if selfie.content_type not in allowed_content_types or garment.content_type not in allowed_content_types:
        raise HTTPException(status_code=400, detail="Please use JPG or PNG images for the photo and garment.")
    selfie_bytes, garment_bytes = await selfie.read(), await garment.read()
    if not selfie_bytes or not garment_bytes:
        raise HTTPException(status_code=400, detail="A photo and garment image are both required.")
    if len(selfie_bytes) > 10 * 1024 * 1024 or len(garment_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Please use images smaller than 10 MB.")
    if garment_category not in {"upper_body", "full_body"}:
        raise HTTPException(status_code=400, detail="The selected garment category is not supported.")
    if settings.demo_mode:
        return {"mode": "demo", "message": "Virtual try-on is ready to connect."}
    if not settings.youcam_api_key:
        raise HTTPException(status_code=503, detail="YouCam API key is not configured.")
    try:
        result: VirtualTryOnResult = await YouCamClient(
            settings.youcam_api_key, settings.youcam_api_base_url
        ).try_on_clothes(
            selfie.filename or "wearwell-source.jpg", selfie.content_type, selfie_bytes,
            garment.filename or "wearwell-garment.jpg", garment.content_type, garment_bytes,
            garment_category,
        )
    except YouCamError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {"mode": "live", **result.__dict__}
