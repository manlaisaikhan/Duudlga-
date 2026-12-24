"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { saveTypingResult } from "@/lib/practice-save";

export type TypingSaveState = { ok: boolean; score?: number; error?: string };

export async function saveTyping(input: {
  kind: "word" | "sentence";
  elementId: string | null;
  text: string;
  score: number;
}): Promise<TypingSaveState> {
  const user = await requireUser();
  const kind = input.kind === "sentence" ? "sentence" : "word";
  const text = String(input.text ?? "").trim().slice(0, 500);
  if (!text) return { ok: false, error: "Текст хоосон байна." };
  const score = Math.max(0, Math.min(100, Math.round(Number(input.score) || 0)));

  let elementId: string | null = null;
  if (input.elementId) {
    const found =
      kind === "word"
        ? await prisma.vocabulary.findFirst({
            where: { id: input.elementId, language: user.language },
            select: { id: true },
          })
        : await prisma.sentence.findFirst({
            where: { id: input.elementId, language: user.language },
            select: { id: true },
          });
    elementId = found?.id ?? null;
  }

  try {
    const saved = await saveTypingResult({ userId: user.id, kind, elementId, text, score });
    revalidatePath("/dashboard");
    revalidatePath("/typing");
    return { ok: true, score: saved.score };
  } catch {
    return { ok: false, error: "Оноог хадгалж чадсангүй. Дахин оролдоно уу." };
  }
}
