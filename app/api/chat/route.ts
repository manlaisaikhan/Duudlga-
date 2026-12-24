import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { chatReply, geminiConfigured, type ChatTurn } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = { conversationId?: string | null; message?: string; topic?: string; level?: string; mode?: string };

const MODES = ["DAILY", "FREE_TALK", "JOB_INTERVIEW", "TRAVEL", "BUSINESS", "IELTS"] as const;

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  if (!geminiConfigured) {
    return NextResponse.json(
      { error: "Gemini тохируулаагүй байна. .env.local файлд GEMINI_API_KEY оруулна уу." },
      { status: 503 },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна." }, { status: 400 });
  }

  const message = (body.message ?? "").trim();
  if (!message) return NextResponse.json({ error: "Мессеж хоосон байна." }, { status: 400 });
  if (message.length > 1500) return NextResponse.json({ error: "Мессеж хэт урт байна." }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { level: true, language: true } });
  const level = body.level ?? user?.level ?? "A1";
  const language = user?.language ?? "ENGLISH";

  let conversationId = body.conversationId ?? null;
  if (conversationId) {
    const existing = await prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      select: { id: true },
    });
    if (!existing) conversationId = null;
  }

  const mode = MODES.find((item) => item === body.mode) ?? "DAILY";

  if (!conversationId) {
    const created = await prisma.conversation.create({
      data: {
        userId,
        title: message.slice(0, 60),
        level: level as never,
        mode,
        topic: (body.topic ?? "Чөлөөт яриа").slice(0, 60),
      },
    });
    conversationId = created.id;
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { id: true, topic: true, level: true, mode: true },
  });
  if (!conversation) return NextResponse.json({ error: "Ярилцлага олдсонгүй." }, { status: 404 });

  const previous = await prisma.conversationMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: 20,
    select: { role: true, content: true },
  });

  const history: ChatTurn[] = previous.map((m) => ({
    role: m.role === "USER" ? "user" : "assistant",
    content: m.content,
  }));

  const userMessage = await prisma.conversationMessage.create({
    data: { conversationId, role: "USER", content: message },
  });

  try {
    const ai = await chatReply({
      level: conversation.level ?? level,
      topic: conversation.topic ?? "Чөлөөт яриа",
      history,
      message,
      language,
      mode: conversation.mode,
    });

    const [assistantMessage] = await Promise.all([
      prisma.conversationMessage.create({
        data: {
          conversationId,
          role: "ASSISTANT",
          content: ai.reply,
          suggestion: ai.suggestion || null,
        },
      }),
      prisma.conversationMessage.update({
        where: { id: userMessage.id },
        data: {
          correction: ai.correction || null,
          explanationMn: ai.explanationMn || null,
        },
      }),
      prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } }),
    ]);

    return NextResponse.json({
      conversationId,
      mode: conversation.mode,
      user: {
        id: userMessage.id,
        role: "user",
        content: message,
        correction: ai.correction,
        explanationMn: ai.explanationMn,
      },
      assistant: {
        id: assistantMessage.id,
        role: "assistant",
        content: ai.reply,
        suggestion: ai.suggestion,
        newWords: ai.newWords,
      },
    });
  } catch (error) {
    await prisma.conversationMessage.delete({ where: { id: userMessage.id } }).catch(() => undefined);
    const text = error instanceof Error ? error.message : "AI алдаа";
    const messageText =
      text === "GEMINI_NOT_CONFIGURED"
        ? "Gemini түлхүүр байхгүй байна."
        : text.includes("API key") || text.includes("PERMISSION")
          ? "Gemini түлхүүр буруу эсвэл хүчингүй байна."
          : "AI хариу өгч чадсангүй. Дахин оролдоно уу.";
    return NextResponse.json({ error: messageText, detail: text.slice(0, 200) }, { status: 502 });
  }
}
