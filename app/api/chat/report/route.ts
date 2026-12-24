import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateConversationReport, geminiConfigured, type ChatTurn } from "@/lib/gemini";
import { chatModeInfo, type ChatReport } from "@/lib/chat-modes";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Яриа дууссаны дараа AI-аас алдааны тайлан гаргуулж, Conversation.report-д хадгална. */
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  if (!geminiConfigured) {
    return NextResponse.json(
      { error: "Gemini тохируулаагүй байна. Тайлан гаргахын тулд GEMINI_API_KEY оруулна уу." },
      { status: 503 },
    );
  }

  let body: { conversationId?: string };
  try {
    body = (await request.json()) as { conversationId?: string };
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна." }, { status: 400 });
  }

  const conversationId = (body.conversationId ?? "").trim();
  if (!conversationId) return NextResponse.json({ error: "Ярилцлага сонгоогүй байна." }, { status: 400 });

  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    select: {
      id: true,
      level: true,
      mode: true,
      messages: { orderBy: { createdAt: "asc" }, select: { role: true, content: true } },
    },
  });
  if (!conversation) return NextResponse.json({ error: "Ярилцлага олдсонгүй." }, { status: 404 });

  const turns: ChatTurn[] = conversation.messages.map((m) => ({
    role: m.role === "USER" ? "user" : "assistant",
    content: m.content,
  }));
  if (turns.filter((t) => t.role === "user").length < 1) {
    return NextResponse.json({ error: "Тайлан гаргахын тулд дор хаяж нэг мессеж бичнэ үү." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { language: true } });

  try {
    const generated = await generateConversationReport({
      level: conversation.level,
      mode: chatModeInfo(conversation.mode).mn,
      language: user?.language ?? "ENGLISH",
      messages: turns,
    });

    const report: ChatReport = { ...generated, createdAt: new Date().toISOString() };
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { report: JSON.stringify(report) },
    });

    return NextResponse.json({ report });
  } catch (error) {
    const text = error instanceof Error ? error.message : "AI алдаа";
    const message =
      text === "GEMINI_NOT_CONFIGURED"
        ? "Gemini түлхүүр байхгүй байна."
        : text.includes("API key") || text.includes("PERMISSION")
          ? "Gemini түлхүүр буруу эсвэл хүчингүй байна."
          : "Тайлан гаргаж чадсангүй. Дахин оролдоно уу.";
    return NextResponse.json({ error: message, detail: text.slice(0, 200) }, { status: 502 });
  }
}
