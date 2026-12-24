import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { geminiConfigured, translateToMongolian } from "@/lib/gemini";
import { translateWithGoogle } from "@/lib/googleTranslate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });

  let body: { text?: string };
  try {
    body = (await request.json()) as { text?: string };
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна." }, { status: 400 });
  }

  const text = (body.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "Текст хоосон байна." }, { status: 400 });
  if (text.length > 2000) return NextResponse.json({ error: "Текст хэт урт байна." }, { status: 400 });

  const errors: string[] = [];
  let translation = "";
  let provider = "";

  if (geminiConfigured) {
    try {
      translation = await translateToMongolian(text);
      provider = "gemini";
    } catch (error) {
      errors.push(error instanceof Error ? error.message.slice(0, 120) : "gemini");
    }
  }

  if (!translation) {
    try {
      translation = await translateWithGoogle(text, "mn");
      provider = "google";
    } catch (error) {
      errors.push(error instanceof Error ? error.message.slice(0, 120) : "google");
    }
  }

  if (!translation) {
    return NextResponse.json(
      {
        error: "Орчуулж чадсангүй. Gemini эсвэл Google Translate холболтоо шалгаад дахин оролдоно уу.",
        detail: errors.join(" | ").slice(0, 200),
      },
      { status: 502 },
    );
  }

  return NextResponse.json({ translation, provider });
}
