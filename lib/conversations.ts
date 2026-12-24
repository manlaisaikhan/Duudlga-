import "server-only";

import { prisma } from "@/lib/db";
import type { ChatReport } from "@/lib/chat-modes";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  correction: string | null;
  explanationMn: string | null;
  suggestion: string | null;
};

export type ConversationSummary = {
  id: string;
  title: string;
  topic: string | null;
  mode: string;
  level: string;
  updatedAt: Date;
  count: number;
  hasReport: boolean;
};

function parseReport(raw: string | null): ChatReport | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ChatReport;
    if (!parsed || typeof parsed !== "object" || typeof parsed.summaryMn !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getConversations(userId: string): Promise<ConversationSummary[]> {
  const rows = await prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: 12,
    select: {
      id: true,
      title: true,
      topic: true,
      mode: true,
      level: true,
      updatedAt: true,
      report: true,
      _count: { select: { messages: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    topic: row.topic,
    mode: row.mode,
    level: row.level,
    updatedAt: row.updatedAt,
    count: row._count.messages,
    hasReport: Boolean(row.report),
  }));
}

export async function getConversation(userId: string, id: string) {
  const conversation = await prisma.conversation.findFirst({
    where: { id, userId },
    select: {
      id: true,
      topic: true,
      mode: true,
      level: true,
      report: true,
      messages: {
        orderBy: { createdAt: "asc" },
        select: { id: true, role: true, content: true, correction: true, explanationMn: true, suggestion: true },
      },
    },
  });
  if (!conversation) return null;

  return {
    id: conversation.id,
    topic: conversation.topic,
    mode: conversation.mode,
    level: conversation.level,
    report: parseReport(conversation.report),
    messages: conversation.messages.map<ChatMessage>((m) => ({
      id: m.id,
      role: m.role === "USER" ? "user" : "assistant",
      content: m.content,
      correction: m.correction,
      explanationMn: m.explanationMn,
      suggestion: m.suggestion,
    })),
  };
}
