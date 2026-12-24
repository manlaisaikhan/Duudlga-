"""NVIDIA NeMo Speech HTTP сервер (ASR + сонголтоор TTS).

Ажиллуулах:
    cd nemo-server
    uv venv --python 3.12 && source .venv/bin/activate
    uv pip install -r requirements.txt
    uvicorn server:app --host 127.0.0.1 --port 8010

Орчны хувьсагч:
    NEMO_API_KEY        (сонголтоор) Bearer token — Next.js талаас NEMO_API_KEY
    NEMO_ASR_MODEL      анхдагч: nvidia/parakeet-tdt-0.6b-v2 (англи)
    NEMO_ASR_MODEL_KO   солонгос ASR модель (сонголтоор; байхгүй бол ko хүсэлт 422 буцаана)
    NEMO_TTS_MODEL      сонголтоор: nvidia/magpie_tts_multilingual_357m
    NEMO_DEVICE         auto | cpu | cuda  (анхдагч auto)
    NEMO_MAX_UPLOAD_MB  анхдагч 8
"""

import io
import os
import tempfile
import threading
import wave
from typing import Optional

import numpy as np
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field

ASR_MODEL = os.environ.get("NEMO_ASR_MODEL", "nvidia/parakeet-tdt-0.6b-v2")
ASR_MODEL_KO = os.environ.get("NEMO_ASR_MODEL_KO", "").strip()
TTS_MODEL = os.environ.get("NEMO_TTS_MODEL", "").strip()
API_KEY = os.environ.get("NEMO_API_KEY", "")
MAX_BYTES = int(os.environ.get("NEMO_MAX_UPLOAD_MB", "8")) * 1024 * 1024
DEVICE_ENV = os.environ.get("NEMO_DEVICE", "auto").strip().lower()

app = FastAPI(title="Duudlga NVIDIA NeMo Speech server")
asr_models: dict = {}
tts_model = None
device = "cpu"
lock = threading.Lock()


def _resolve_device() -> str:
    try:
        import torch

        if DEVICE_ENV == "cpu":
            return "cpu"
        if DEVICE_ENV == "cuda" and not torch.cuda.is_available():
            return "cpu"
        return "cuda" if torch.cuda.is_available() else "cpu"
    except Exception:
        return "cpu"


def _check_auth(authorization: Optional[str]) -> None:
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")


def _load_asr(model_name: str):
    import nemo.collections.asr as nemo_asr

    model = nemo_asr.models.ASRModel.from_pretrained(model_name, map_location=device)
    model.eval()
    try:
        model = model.to(device)
    except Exception:
        pass
    return model


def _get_ko_model():
    if not ASR_MODEL_KO:
        raise HTTPException(
            status_code=422,
            detail="Korean ASR model is not configured. Set NEMO_ASR_MODEL_KO to a Korean-capable checkpoint.",
        )
    if "ko" not in asr_models:
        asr_models["ko"] = _load_asr(ASR_MODEL_KO)
    return asr_models["ko"]


@app.on_event("startup")
def startup() -> None:
    global device
    device = _resolve_device()
    asr_models["en"] = _load_asr(ASR_MODEL)


@app.get("/health")
def health() -> dict:
    return {
        "ok": True,
        "device": device,
        "asr_model": ASR_MODEL,
        "asr_model_ko": ASR_MODEL_KO or None,
        "tts_model": TTS_MODEL or None,
        "loaded_asr": sorted(asr_models.keys()),
        "tts_loaded": tts_model is not None,
    }


def _ensure_16k_mono(path: str) -> str:
    """NeMo 16 kHz mono WAV хүлээдэг. Өөр формат ирвэл best-effort хөрвүүлнэ."""
    try:
        with wave.open(path, "rb") as wf:
            if wf.getnchannels() == 1 and wf.getframerate() == 16000 and wf.getsampwidth() == 2:
                return path
    except Exception:
        pass
    try:
        import librosa
        import soundfile as sf

        data, _ = librosa.load(path, sr=16000, mono=True)
        out_path = path + ".16k.wav"
        sf.write(out_path, data, 16000, subtype="PCM_16")
        return out_path
    except Exception:
        return path


def _transcribe_file(model, path: str) -> str:
    outputs = model.transcribe([path], batch_size=1)
    if not outputs:
        return ""
    first = outputs[0]
    text = getattr(first, "text", None)
    if text is None:
        text = first if isinstance(first, str) else str(first)
    return str(text).strip()


@app.post("/transcribe")
def transcribe(
    audio: UploadFile = File(...),
    language: str = Form(default="en"),
    authorization: Optional[str] = Header(default=None),
) -> dict:
    _check_auth(authorization)
    raw = audio.file.read(MAX_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="Audio is empty.")
    if len(raw) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Audio file is too large.")
    if len(raw) < 2000:
        raise HTTPException(status_code=400, detail="Audio is too short.")

    lang = "ko" if str(language).lower().startswith("ko") else "en"
    model = _get_ko_model() if lang == "ko" else asr_models.get("en")
    if model is None:
        model = _load_asr(ASR_MODEL)
        asr_models["en"] = model

    tmp_path = None
    converted = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp.write(raw)
            tmp_path = tmp.name
        converted = _ensure_16k_mono(tmp_path)
        with lock:
            text = _transcribe_file(model, converted)
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Transcription failed: {exc}") from exc
    finally:
        for path in {tmp_path, converted}:
            if path and os.path.exists(path):
                try:
                    os.remove(path)
                except OSError:
                    pass

    return {
        "text": text,
        "provider": "nemo",
        "model": ASR_MODEL_KO if lang == "ko" else ASR_MODEL,
        "language": lang,
        "device": device,
    }


class TtsRequest(BaseModel):
    text: str = Field(min_length=1, max_length=600)
    lang: str = "en"
    speaker_index: int = Field(default=0, ge=0, le=20)


def _get_tts_model():
    global tts_model
    if not TTS_MODEL:
        raise HTTPException(status_code=503, detail="NeMo TTS model is not configured. Set NEMO_TTS_MODEL.")
    if tts_model is None:
        from nemo.collections.tts.models import MagpieTTSModel

        model = MagpieTTSModel.from_pretrained(TTS_MODEL, map_location=device)
        model = model.eval()
        try:
            model = model.to(device)
        except Exception:
            pass
        tts_model = model
    return tts_model


@app.post("/tts")
def tts(req: TtsRequest, authorization: Optional[str] = Header(default=None)) -> Response:
    _check_auth(authorization)
    model = _get_tts_model()
    lang = "ko" if req.lang.lower().startswith("ko") else "en"
    text = req.text.strip()
    with lock:
        try:
            audio, audio_len = model.do_tts(
                text,
                language=lang,
                apply_TN=False,
                speaker_index=req.speaker_index,
            )
        except Exception as exc:  # noqa: BLE001
            raise HTTPException(status_code=500, detail=f"TTS failed: {exc}") from exc

    length = int(audio_len[0]) if hasattr(audio_len, "__getitem__") else int(audio_len)
    arr = audio[0, :length].detach().cpu().numpy()
    sample_rate = int(getattr(model, "sample_rate", getattr(model, "output_sample_rate", 22050)))
    pcm16 = (np.clip(arr, -1.0, 1.0) * 32767.0).astype("<i2")

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm16.tobytes())
    return Response(content=buf.getvalue(), media_type="audio/wav")
