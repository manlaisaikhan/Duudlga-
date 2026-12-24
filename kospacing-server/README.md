# PyKoSpacing сервер (солонгос зай тавих туслах)

Энэ сервер нь `haven-jeon/PyKoSpacing` (GPL-3.0) загварыг HTTP үйлчилгээ болгон
ажиллуулна. Аппын `/api/spacing` endpoint нь солонгос `띄어쓰기` (зай тавих)
дасгалын тусламж авахад үүнийг дуудна.

Vercel дээр Python ажиллахгүй тул тусдаа компьютер эсвэл сервер дээр ажиллуулна.
Тохируулаагүй үед апп бүрэн ажиллана — зөв хариултыг өөрөө харуулах сонголт бий.

## 1. Суулгах

Python 3.9–3.11 орчин хэрэгтэй.

```bash
pip install "pykospacing @ git+https://github.com/haven-jeon/PyKoSpacing.git"
pip install -r requirements.txt
```

Анх ачаалахад PyKoSpacing-ийн загвар (~2.4MB) татагдана.

## 2. Ажиллуулах

`kospacing-server` фолдер дотор:

```bash
uvicorn server:app --host 127.0.0.1 --port 8100
```

Шалгах: `curl http://127.0.0.1:8100/health`

## 3. Аппд холбох

`.env.local` (болон Vercel-ийн Environment Variables) файлд нэмнэ:

```
KOSPACING_API_URL="http://127.0.0.1:8100"
# сонголтоор, серверийг хамгаалах бол:
KOSPACING_API_KEY=""
```

Next.js апп өөр газар байгаа бол `KOSPACING_API_URL`-д тэр серверийн хүрч болох
хаягийг (жишээ нь Cloudflare Tunnel эсвэл VPS-ийн public URL) өгнө.
