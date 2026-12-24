import "server-only";

import { prisma } from "@/lib/db";
import type { CefrLevel } from "@/lib/levels";
import type { Language } from "@/lib/languages";

export type TypingWord = { id: string | null; text: string; translation: string };
export type TypingSentence = { id: string; text: string; translation: string };

export async function getTypingItems(userId: string): Promise<{
  language: Language;
  level: CefrLevel;
  words: TypingWord[];
  sentences: TypingSentence[];
}> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { level: true, language: true } });
  const level = (user?.level ?? "A1") as CefrLevel;
  const language = (user?.language ?? "ENGLISH") as Language;

  const [words, sentences] = await Promise.all([
    prisma.vocabulary.findMany({
      where: { language, level },
      orderBy: { word: "asc" },
      take: 60,
      select: { id: true, word: true, translation: true },
    }),
    prisma.sentence.findMany({
      where: { language, level },
      orderBy: { text: "asc" },
      take: 40,
      select: { id: true, text: true, translation: true },
    }),
  ]);

  return {
    language,
    level,
    words: words.map((w) => ({ id: w.id, text: w.word, translation: w.translation })),
    sentences: sentences.map((s) => ({ id: s.id, text: s.text, translation: s.translation })),
  };
}
