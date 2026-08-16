"""Small, server-only client for the YouCam Skin Analysis v2.1 workflow."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from typing import Any

import httpx


class YouCamError(Exception):
    """A safe error that can be shown to a WearWell user."""


@dataclass(frozen=True)
class SkinAnalysisResult:
    task_id: str
    task_status: str
    summary: str
    context_tags: list[str]


@dataclass(frozen=True)
class VirtualTryOnResult:
    task_id: str
    task_status: str
    result_url: str


class YouCamClient:
    """Runs YouCam's file upload → async task → polling sequence."""

    def __init__(self, api_key: str, api_base_url: str, poll_attempts: int = 20) -> None:
        self._headers = {"Authorization": f"Bearer {api_key}"}
        self._base_url = api_base_url.rstrip("/")
        self._poll_attempts = poll_attempts

    async def analyse_skin(self, file_name: str, content_type: str, image_bytes: bytes) -> SkinAnalysisResult:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
            file_id, upload = await self._create_upload(client, file_name, content_type, len(image_bytes))
            await self._upload_image(client, upload, image_bytes)
            task_id = await self._create_task(client, file_id)
            task_data = await self._poll_task(client, task_id)
        return self._normalise(task_id, task_data)

    async def try_on_clothes(
        self,
        source_name: str,
        source_type: str,
        source_bytes: bytes,
        garment_name: str,
        garment_type: str,
        garment_bytes: bytes,
        garment_category: str,
    ) -> VirtualTryOnResult:
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            source_file_id = await self._upload_for_feature(client, "cloth-v3", source_name, source_type, source_bytes)
            garment_file_id = await self._upload_for_feature(client, "cloth-v3", garment_name, garment_type, garment_bytes)
            response = await client.post(
                f"{self._base_url}/s2s/v2.0/task/cloth-v3",
                headers={**self._headers, "Content-Type": "application/json"},
                json={"src_file_id": source_file_id, "ref_file_id": garment_file_id, "garment_category": garment_category},
            )
            data = self._read_response(response, "We could not start your virtual try-on.")
            try:
                task_id = data["data"]["task_id"]
            except (KeyError, TypeError) as error:
                raise YouCamError("The virtual try-on service returned an unexpected response.") from error
            task_data = await self._poll_clothes_task(client, task_id)
        try:
            return VirtualTryOnResult(task_id=task_id, task_status="success", result_url=task_data["results"]["url"])
        except (KeyError, TypeError) as error:
            raise YouCamError("The virtual try-on result was unavailable. Please try again.") from error

    async def _create_upload(
        self, client: httpx.AsyncClient, file_name: str, content_type: str, file_size: int
    ) -> tuple[str, dict[str, Any]]:
        response = await client.post(
            f"{self._base_url}/s2s/v2.1/file/skin-analysis",
            headers={**self._headers, "Content-Type": "application/json"},
            json={"files": [{"content_type": content_type, "file_name": file_name, "file_size": file_size}]},
        )
        data = self._read_response(response, "Could not prepare your photo for analysis.")
        try:
            upload = data["data"]["files"][0]
            return upload["file_id"], upload["requests"][0]
        except (KeyError, IndexError, TypeError) as error:
            raise YouCamError("The photo-upload service returned an unexpected response.") from error

    async def _upload_for_feature(
        self, client: httpx.AsyncClient, feature: str, file_name: str, content_type: str, image_bytes: bytes
    ) -> str:
        response = await client.post(
            f"{self._base_url}/s2s/v2.0/file/{feature}",
            headers={**self._headers, "Content-Type": "application/json"},
            json={"files": [{"content_type": content_type, "file_name": file_name, "file_size": len(image_bytes)}]},
        )
        data = self._read_response(response, "Could not prepare your virtual try-on image.")
        try:
            upload = data["data"]["files"][0]
            await self._upload_image(client, upload["requests"][0], image_bytes)
            return upload["file_id"]
        except (KeyError, IndexError, TypeError) as error:
            raise YouCamError("The virtual try-on upload service returned an unexpected response.") from error

    async def _upload_image(self, client: httpx.AsyncClient, upload: dict[str, Any], image_bytes: bytes) -> None:
        headers = upload.get("headers") or {}
        response = await client.put(upload["url"], content=image_bytes, headers=headers)
        if response.is_error:
            raise YouCamError("We could not upload your photo securely. Please try again.")

    async def _create_task(self, client: httpx.AsyncClient, file_id: str) -> str:
        response = await client.post(
            f"{self._base_url}/s2s/v2.1/task/skin-analysis",
            headers={**self._headers, "Content-Type": "application/json"},
            json={
                "src_file_id": file_id,
                # Keep a consistent SD analysis set. YouCam does not allow mixing SD and HD actions.
                "dst_actions": ["wrinkle", "pore", "texture", "acne"],
                "format": "json",
            },
        )
        data = self._read_response(response, "We could not start your skin snapshot.")
        try:
            return data["data"]["task_id"]
        except (KeyError, TypeError) as error:
            raise YouCamError("The analysis service returned an unexpected response.") from error

    async def _poll_task(self, client: httpx.AsyncClient, task_id: str) -> dict[str, Any]:
        for attempt in range(self._poll_attempts):
            response = await client.get(f"{self._base_url}/s2s/v2.1/task/skin-analysis/{task_id}", headers=self._headers)
            data = self._read_response(response, "We could not retrieve your skin snapshot.")
            task_data = data.get("data", {})
            status = task_data.get("task_status")
            if status == "success":
                return task_data
            if status == "error":
                raise YouCamError("Your photo could not be analysed. Try another well-lit, front-facing selfie.")
            await asyncio.sleep(min(1.0 + attempt * 0.2, 3.0))
        raise YouCamError("Your skin snapshot is taking longer than expected. Please try again.")

    async def _poll_clothes_task(self, client: httpx.AsyncClient, task_id: str) -> dict[str, Any]:
        for attempt in range(self._poll_attempts):
            response = await client.get(f"{self._base_url}/s2s/v2.0/task/cloth-v3/{task_id}", headers=self._headers)
            data = self._read_response(response, "We could not retrieve your virtual try-on.")
            task_data = data.get("data", {})
            status = task_data.get("task_status")
            if status == "success":
                return task_data
            if status == "error":
                raise YouCamError("Your photo and garment could not be combined. Try a clear, front-facing upper-body photo.")
            await asyncio.sleep(min(1.5 + attempt * 0.25, 3.5))
        raise YouCamError("Your virtual try-on is taking longer than expected. Please try again.")

    @staticmethod
    def _read_response(response: httpx.Response, fallback: str) -> dict[str, Any]:
        if response.is_error:
            if response.status_code in {400, 413, 422}:
                raise YouCamError("Please use a clear, supported selfie and try again.")
            if response.status_code in {401, 403}:
                raise YouCamError("The analysis service is not configured correctly. Please try again later.")
            raise YouCamError(fallback)
        try:
            return response.json()
        except ValueError as error:
            raise YouCamError(fallback) from error

    @staticmethod
    def _normalise(task_id: str, task_data: dict[str, Any]) -> SkinAnalysisResult:
        # Do not expose a medical score or present the response as a diagnosis. The raw result
        # remains server-side; WearWell uses the completed analysis only as styling context.
        action_names = task_data.get("results", {}).keys() if isinstance(task_data.get("results"), dict) else []
        labels = {
            "wrinkle": "texture-aware styling",
            "pore": "texture-aware styling",
            "texture": "texture-aware styling",
            "acne": "confidence-first styling",
        }
        context_tags = list(dict.fromkeys(labels[action] for action in action_names if action in labels))
        return SkinAnalysisResult(
            task_id=task_id,
            task_status="success",
            summary="Your visual styling snapshot is ready.",
            context_tags=context_tags or ["confidence-first styling"],
        )
