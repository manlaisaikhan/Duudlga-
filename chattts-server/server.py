"""ChatTTS HTTP сервер.

Ажиллуулах:
    pip install -r requirements.txt
    uvicorn server:app --host 127.0.0.1 --port 8000

Эсвэл ChatTTS repo-г clone хийсэн бол:
    CHATTTS_REPO=/path/to/ChatTTS uvicorn server:app --host 127.0.0.1 --port 8000
"""

import io
import os
import sys
import threading
import wave
from typing import Optional

import numpy as np
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

REPO = os.environ.get("CHATTTS_REPO", os.path.join(os.path.dirname(os.path.abspath(__file__)), "ChatTTS"))
if os.path.isdir(REPO):
    sys.path.insert(0, REPO)

import ChatTTS  # noqa: E402

API_KEY = os.environ.get("CHATTTS_API_KEY", "")
SAMPLE_RATE = 24000

app = FastAPI(title="Duudlga ChatTTS server")
chat: Optional[ChatTTS.Chat] = None
lock = threading.Lock()


@app.on_event("startup")
def load_model() -> None:
    global chat
    chat = ChatTTS.Chat()
    loaded = chat.load(source="huggingface", compile=False)
    if not loaded:
        raise RuntimeError("ChatTTS models failed to load")


class TtsRequest(BaseModel):
    text: str = Field(min_length=1, max_length=600)
    speed: int = Field(default=4, ge=1, le=9)


@app.get("/health")
def health() -> dict:
    return {"ok": chat is not None}


@app.post("/tts")
def tts(req: TtsRequest, authorization: Optional[str] = Header(default=None)) -> Response:
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")
    if chat is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    params_infer_code = {"prompt": f"[speed_{req.speed}]"}
    with lock:
        wavs = chat.infer([req.text], params_infer_code=params_infer_code)

    if not wavs:
        raise HTTPException(status_code=500, detail="Empty audio")

    audio = np.asarray(wavs[0], dtype=np.float32).reshape(-1)
    pcm = (np.clip(audio, -1.0, 1.0) * 32767.0).astype("<i2")

    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(pcm.tobytes())

    return Response(content=buf.getvalue(), media_type="audio/wav")
