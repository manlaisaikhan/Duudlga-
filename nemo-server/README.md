# NVIDIA NeMo Speech сервер (сонголтоор)

Duudlga апп нь хэрэглэгчийн хэлсэн үгийг танихдаа NVIDIA NeMo Speech-ийг ашиглах боломжтой.
Энэ хавтас нь NeMo-г HTTP сервер болгон ажиллуулж, Next.js апптай холбоно.

NeMo нь Python сан тул Vercel дээр шууд ажиллахгүй. Серверийг өөрийн компьютер дээр
(эсвэл NVIDIA GPU-тэй Linux сервер дээр) ажиллуулаад, апп руу нь `NEMO_API_URL`-ээр холбоно.

## Юу ажиллах вэ

| Функц | Зам | Загвар |
|---|---|---|
| Хэлсэн үгийг таних (ASR) | `POST /transcribe` | `nvidia/parakeet-tdt-0.6b-v2` (англи, анхдагч) |
| Солонгос ASR (сонголтоор) | `POST /transcribe` (`language=ko`) | `NEMO_ASR_MODEL_KO` (солонгос дэмждэг checkpoint) |
| Дуу хоолой үүсгэх (сонголтоор) | `POST /tts` | `NEMO_TTS_MODEL`, жишээ: `nvidia/magpie_tts_multilingual_357m` |
| Эрүүл мэнд | `GET /health` | — |

Апп дээр NeMo идэвхтэй бол:
- **Дуудлагын дасгал, Дуудлага шалгах, Хичээл**: бичлэгийг NeMo таниад, үг тус бүрээр оноо гаргана.
  (Azure тохируулсан бол англи хэлэнд Azure давуу эрхтэй хэвээр.)
- **AI Speaking Partner**: микрофоны яриаг NeMo таниад, AI багш руу илгээнэ. Chrome-ийн
  хөтчийн танилт шаардахгүй болно.
- **Дуу хоолой уншуулах**: Google Translate ажиллахгүй үед NeMo TTS (тохируулсан бол) нөөц болно.

NeMo тохируулаагүй бол апп өмнөх замаараа (Gemini / хөтчийн танилт / Google Translate) ажиллана.

## Суулгах (macOS Apple Silicon, CPU)

NeMo Speech 3.0 нь Python 3.12+, PyTorch 2.7+ шаардана. Хамгийн хялбар нь `uv`:

```bash
cd nemo-server
uv venv --python 3.12
source .venv/bin/activate
uv pip install torch torchaudio
uv pip install -r requirements.txt
```

Зөвхөн ASR хэрэгтэй бол `requirements.txt` доторх `nemo-toolkit[asr,tts]`-г
`nemo-toolkit[asr]` гэж солино (TTS загвар хөндөхгүй).

Анх ажиллуулахад загвар HuggingFace-ээс татагдана (Parakeet 0.6B ≈ 1-2 GB).
Интернэт, дискний зай хэрэгтэй.

## Ажиллуулах

```bash
uvicorn server:app --host 127.0.0.1 --port 8010
```

Шалгах:

```bash
curl http://127.0.0.1:8010/health
curl -F "audio=@speech.wav" -F "language=en" http://127.0.0.1:8010/transcribe
```

## Орчны хувьсагч

| Нэр | Анхдагч | Тайлбар |
|---|---|---|
| `NEMO_API_KEY` | хоосон | Bearer token. Тавьсан бол Next.js талд мөн `NEMO_API_KEY` тавина. |
| `NEMO_ASR_MODEL` | `nvidia/parakeet-tdt-0.6b-v2` | Англи ASR загвар |
| `NEMO_ASR_MODEL_KO` | хоосон | Солонгос дэмждэг ASR checkpoint. Хоосон бол солонгос хүсэлтийг 422-оор буцааж, апп Gemini/хөтөч рүү шилжинэ. |
| `NEMO_TTS_MODEL` | хоосон | Жишээ: `nvidia/magpie_tts_multilingual_357m`. Хоосон бол `/tts` 503 буцаана. |
| `NEMO_DEVICE` | `auto` | `cpu`, `cuda`, эсвэл `auto` |
| `NEMO_MAX_UPLOAD_MB` | `8` | Хүлээх аудионы дээд хэмжээ |

## Next.js талд холбох

`.env.local` (локал) болон Vercel → Settings → Environment Variables (production):

```dotenv
NEMO_API_URL="http://127.0.0.1:8010"
NEMO_API_KEY=""
```

Чухал:
- Локал `npm run dev` дээр `http://127.0.0.1:8010` ажиллана.
- Vercel production дээр `127.0.0.1` нь Vercel-ийн сервер учраас таны компьютерт хүрэхгүй.
  Production-д ашиглах бол серверийг нийтэд нээлттэй HTTPS хаягтай болгоно (жишээ нь:
  NVIDIA GPU-тэй VPS, Cloudflare Tunnel / ngrok, эсвэл NeMo-г ажиллуулсан Docker сервер).
  Дараа нь Vercel дээр `NEMO_API_URL`-г тэр хаягаар тавина. `NEMO_API_KEY` заавал тавина.
- `NEMO_ASR_MODEL_KO`: солонгос хэлний ASR загварыг сонгохдоо NeMo/HuggingFace дээрх
  солонгос дэмждэг ASR checkpoint-ийн нэрийг бичнэ. Байхгүй бол солонгос хэрэглэгчид
  өмнөх нөөц зам (Gemini эсвэл хөтчийн танилт) ажиллана.

## TTS (Magpie) тухай

`NEMO_TTS_MODEL=nvidia/magpie_tts_multilingual_357m` гэж тавихад эхний `/tts` хүсэлтэд
загвар ачаалагдана (хэдэн GB, GPU хүчтэй санал болгож байна). `do_tts()`-ийн гарын үсэг
NeMo хувилбараас хамаарч өөрчлөгдөж болзошгүй тул алдаа гарвал `nemo-server/server.py`
доторх `_get_tts_model` / `tts` хэсгийг суулгасан NeMo хувилбартай тулгаж үзнэ үү.
Google Translate дуу хоолой аль хэдийн ажиллаж байгаа тул TTS нь зөвхөн нэмэлт нөөц юм.
