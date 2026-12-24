import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { geminiConfigured, translateToMongolian } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  if (!geminiConfigured) {
    return NextResponse.json(
      { error: "Gemini тохируулаагүй байна. .env.local файлд GEMINI_API_KEY оруулна уу." },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as { text?: string };
    const text = (body.text ?? "").trim();
    if (!text) return NextResponse.json({ error: "Текст хоосон байна." }, { status: 400 });
    if (text.length > 2000) return NextResponse.json({ error: "Текст хэт урт байна." }, { status: 400 });

    const translation = await translateToMongolian(text);
    return NextResponse.json({ translation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Алдаа";
    return NextResponse.json({ error: "Орчуулж чадсангүй. Дахин оролдоно уу.", detail: message.slice(0, 200) }, { status: 502 });
  }
}
