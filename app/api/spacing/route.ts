import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 30;

const BASE_URL = (process.env.KOSPACING_API_URL ?? "").replace(/\/+$/, "");
const API_KEY = process.env.KOSPACING_API_KEY ?? "";

/** Солонгос өгүүлбэрийн зайг PyKoSpacing серверээр сэргээнэ. */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  }

  if (!BASE_URL) {
    return NextResponse.json(
      { error: "PyKoSpacing тохируулаагүй байна. KOSPACING_API_URL оруулна уу." },
      { status: 503 },
    );
  }

  let body: { text?: string };
  try {
    body = (await request.json()) as { text?: string };
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна." }, { status: 400 });
  }

  const text = (body.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "Текст хоосон байна." }, { status: 400 });
  if (text.length > 300) return NextResponse.json({ error: "Текст хэт урт байна." }, { status: 400 });

  let upstream: Response;
  try {
    upstream = await fetch(`${BASE_URL}/space`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
      },
      body: JSON.stringify({ text }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
  } catch {
    return NextResponse.json({ error: "PyKoSpacing серверт холбогдож чадсангүй." }, { status: 502 });
  }

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    return NextResponse.json(
      { error: `PyKoSpacing алдаа (${upstream.status}).`, detail: detail.slice(0, 180) },
      { status: 502 },
    );
  }

  try {
    const data = (await upstream.json()) as { text?: string };
    const spaced = String(data.text ?? "").trim();
    if (!spaced) throw new Error("empty");
    return NextResponse.json({ text: spaced });
  } catch {
    return NextResponse.json({ error: "PyKoSpacing хоосон хариу буцаалаа." }, { status: 502 });
  }
}
