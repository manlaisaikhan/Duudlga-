"""PyKoSpacing HTTP сервер (солонгос өгүүлбэрийн зай сэргээх).

Ажиллуулах:
    pip install -r requirements.txt
    uvicorn server:app --host 127.0.0.1 --port 8100
"""

import os
from typing import Optional

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

API_KEY = os.environ.get("KOSPACING_API_KEY", "")

app = FastAPI(title="Duudlga PyKoSpacing server")
spacing = None


@app.on_event("startup")
def load() -> None:
    global spacing
    from pykospacing import Spacing

    spacing = Spacing()


class SpaceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=300)


@app.get("/health")
def health() -> dict:
    return {"ok": spacing is not None}


@app.post("/space")
def space(req: SpaceRequest, authorization: Optional[str] = Header(default=None)) -> dict:
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")
    if spacing is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")
    try:
        result = spacing(req.text)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return {"text": result}
