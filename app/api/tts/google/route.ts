import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { synthesizeGoogleSpeech } from "@/lib/googleTranslate";

export const runtime = "nodejs";
export const maxDuration = 45;

type Body = { text?: string; lang?: string; slow?: boolean };

/** Google Translate-ийн дуу хоолойг серверээр дамжуулан буцаана (CORS-гүй, түлхүүр шаардахгүй). */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна." }, { status: 400 });
  }

  const text = (body.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "Текст хоосон байна." }, { status: 400 });
  if (text.length > 600) return NextResponse.json({ error: "Текст хэт урт байна." }, { status: 400 });

  const raw = (body.lang ?? "en").toLowerCase();
  const lang = raw.startsWith("ko") ? "ko" : "en";

  try {
    const audio = await synthesizeGoogleSpeech(text, lang, Boolean(body.slow));
    if (!audio.byteLength) throw new Error("empty");
    return new NextResponse(new Uint8Array(audio), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Google Translate дуу хоолой авч чадсангүй." }, { status: 502 });
  }
}
