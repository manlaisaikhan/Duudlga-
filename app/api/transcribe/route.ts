import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { geminiConfigured, transcribeAudio } from "@/lib/gemini";
import { nemoConfigured, transcribeWithNemo } from "@/lib/nemo";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Микрофоны горимд ямар ASR сервер байгааг клиентод хэлнэ. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  return NextResponse.json({ nemo: nemoConfigured, gemini: geminiConfigured });
}

/**
 * AI ярилцлагын микрофоны бичлэгийг транскрипт болгоно.
 * Дараалал: NVIDIA NeMo (тохируулсан бол) → Gemini аудио → алдаа.
 */
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Аудио файл ирээгүй." }, { status: 400 });
  }

  const form = await request.formData();
  const audio = form.get("audio");
  if (!(audio instanceof File)) return NextResponse.json({ error: "Аудио файл ирээгүй." }, { status: 400 });
  if (audio.size < 2000) return NextResponse.json({ error: "Бичлэг хэт богино байна. Дахин хэлээрэй." }, { status: 400 });
  if (audio.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Бичлэг хэт том байна (8MB хязгаар)." }, { status: 400 });

  const wav = new Uint8Array(await audio.arrayBuffer());
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { language: true } });
  const language = user?.language ?? "ENGLISH";

  let nemoError: string | null = null;
  if (nemoConfigured) {
    try {
      const heard = await transcribeWithNemo(wav, language);
      return NextResponse.json({ transcript: heard.text, provider: "nemo" });
    } catch (error) {
      nemoError = error instanceof Error ? error.message : "NeMo алдаа";
    }
  }

  if (geminiConfigured) {
    try {
      const transcript = await transcribeAudio(wav, language);
      if (!transcript) {
        return NextResponse.json({ error: "Яриа танигдсангүй. Микрофондоо ойрхон, чанга хэлээрэй." }, { status: 400 });
      }
      return NextResponse.json({ transcript, provider: "gemini" });
    } catch (error) {
      const detail = error instanceof Error ? error.message.slice(0, 160) : "gemini";
      return NextResponse.json(
        { error: "Яриаг таниж чадсангүй. Дахин оролдоно уу.", detail },
        { status: 502 },
      );
    }
  }

  return NextResponse.json(
    {
      error:
        nemoError && nemoError !== "NEMO_LANGUAGE_UNAVAILABLE"
          ? nemoError
          : "Яриа таних үйлчилгээ тохируулаагүй байна. NEMO_API_URL эсвэл GEMINI_API_KEY оруулна уу.",
    },
    { status: 503 },
  );
}
