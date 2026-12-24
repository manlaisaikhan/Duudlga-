# ChatTTS сервер (сонголтоор)

Энэ сервер нь `2noise/ChatTTS` загварыг дуудах HTTP үйлчилгээ болгон ажиллуулна.
Next.js апп нь `/api/tts` endpoint-оор дамжуулан үүнийг дуудна.

ChatTTS нь GPU (4GB+) шаарддаг, `CC BY-NC 4.0` лицензтэй (худалдааны бус).
Vercel дээр ажиллуулах боломжгүй тул тусдаа компьютер эсвэл GPU сервер дээр ажиллуулна.

## 1. Суулгах

Python 3.9–3.11 орчин хэрэгтэй.

```bash
# ChatTTS repo
git clone https://github.com/2noise/ChatTTS.git
cd ChatTTS
pip install -r requirements.txt

# Энэ фолдер руу буцаж очоод
pip install -r requirements.txt
```

`requirements.txt`-ийг эхлээд ChatTTS-ийн фолдер дотор, дараа нь `chattts-server`
фолдер дотор суулгана. Эхний удаад загварын жин (~1GB) Hugging Face-ээс татагдана.

## 2. Ажиллуулах

`chattts-server` фолдер дотор:

```bash
CHATTTS_REPO=/зам/ChatTTS uvicorn server:app --host 127.0.0.1 --port 8000
```

Эсвэл `ChatTTS` repo-г `chattts-server/ChatTTS` гэж clone хийсэн бол:

```bash
uvicorn server:app --host 127.0.0.1 --port 8000
```

Шалгах: `curl http://127.0.0.1:8000/health`

## 3. Аппд холбох

`.env.local` (болон Vercel-ийн Environment Variables) файлд нэмнэ:

```
CHATTTS_API_URL="http://127.0.0.1:8000"
# сонголтоор, серверийг хамгаалах бол:
CHATTTS_API_KEY=""
```

Хэрэв Next.js апп өөр компьютер дээр байгаа бол `CHATTTS_API_URL`-д тэр серверийн
хүрч болох хаягийг (жишээ нь Cloudflare Tunnel эсвэл VPS-ийн public URL) өгнө.

`CHATTTS_API_URL` хоосон бол апп хуучин браузерын дуу хоолойгоор (`speechSynthesis`)
ажиллаад үргэлжилнэ.
