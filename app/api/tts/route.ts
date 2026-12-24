import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { nemoConfigured, synthesizeWithNemo } from "@/lib/nemo";

export const runtime = "nodejs";
export const maxDuration = 60;

const BASE_URL = (process.env.CHATTTS_API_URL ?? "").replace(/\/+$/, "");
const API_KEY = process.env.CHATTTS_API_KEY ?? "";

type Body = { text?: string; speed?: number };

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна." }, { status: 400 });
  }

  const text = (body.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "Текст хоосон байна." }, { status: 400 });
  if (text.length > 600) return NextResponse.json({ error: "Текст хэт урт байна." }, { status: 400 });

  const speed = Math.min(9, Math.max(1, Math.round(Number(body.speed) || 4)));

  if (!BASE_URL) {
    if (!nemoConfigured) {
      return NextResponse.json(
        { error: "ChatTTS болон NVIDIA NeMo TTS тохируулаагүй байна. CHATTTS_API_URL эсвэл NEMO_API_URL + NEMO_TTS_MODEL оруулна уу." },
        { status: 503 },
      );
    }
    // НеМо TTS нөөц: Google TTS / tiny-voca ажиллахгүй үед (зөвхөн англи хэл).
    try {
      const upstream = await synthesizeWithNemo(text, "en", 0);
      const audio = await upstream.arrayBuffer();
      if (!audio.byteLength) throw new Error("NVIDIA NeMo TTS хоосон аудио буцаалаа.");
      return new NextResponse(audio, {
        status: 200,
        headers: {
          "Content-Type": upstream.headers.get("content-type") ?? "audio/wav",
          "Cache-Control": "private, max-age=3600",
        },
      });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "NVIDIA NeMo TTS алдаа." },
        { status: 502 },
      );
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${BASE_URL}/tts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
      },
      body: JSON.stringify({ text, speed }),
      cache: "no-store",
      signal: AbortSignal.timeout(55000),
    });
  } catch {
    return NextResponse.json({ error: "ChatTTS серверт холбогдож чадсангүй." }, { status: 502 });
  }

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    return NextResponse.json(
      { error: `ChatTTS алдаа (${upstream.status}).`, detail: detail.slice(0, 180) },
      { status: 502 },
    );
  }

  const audio = await upstream.arrayBuffer();
  if (!audio.byteLength) {
    return NextResponse.json({ error: "ChatTTS хоосон аудио буцаалаа." }, { status: 502 });
  }

  return new NextResponse(audio, {
    status: 200,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "audio/wav",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
