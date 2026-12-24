import "server-only";

import { prisma } from "@/lib/db";
import type { CefrLevel } from "@/lib/levels";
import type { Language } from "@/lib/languages";

export type PracticeItem = {
  id: string;
  kind: "word" | "sentence";
  text: string;
  translation: string;
  ipa: string | null;
  mnPronunciation: string | null;
  level: CefrLevel;
  category: string;
  bestScore: number;
  attempts: number;
  example?: string;
  exampleTranslation?: string;
};

export async function getPracticeItems(
  userId: string,
): Promise<{ sentences: PracticeItem[]; words: PracticeItem[]; level: CefrLevel; language: Language }> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { level: true, language: true } });
  const level = (user?.level ?? "A1") as CefrLevel;
  const language = (user?.language ?? "ENGLISH") as Language;

  const [sentences, words, sentenceProgress, wordProgress] = await Promise.all([
    prisma.sentence.findMany({
      where: { level: { in: [level] }, language },
      orderBy: { text: "asc" },
      take: 40,
    }),
    prisma.vocabulary.findMany({
      where: { level: { in: [level] }, language },
      orderBy: { word: "asc" },
      take: 60,
    }),
    prisma.userProgress.findMany({
      where: { userId, sentenceId: { not: null } },
      select: { sentenceId: true, bestScore: true, attempts: true },
    }),
    prisma.userProgress.findMany({
      where: { userId, vocabularyId: { not: null } },
      select: { vocabularyId: true, bestScore: true, attempts: true },
    }),
  ]);

  const bySentence = new Map(sentenceProgress.map((p) => [p.sentenceId, p]));
  const byWord = new Map(wordProgress.map((p) => [p.vocabularyId, p]));

  return {
    level,
    language,
    sentences: sentences.map((s) => ({
      id: s.id,
      kind: "sentence" as const,
      text: s.text,
      translation: s.translation,
      ipa: s.ipa,
      mnPronunciation: s.mnPronunciation,
      level: s.level as CefrLevel,
      category: s.category,
      bestScore: bySentence.get(s.id)?.bestScore ?? 0,
      attempts: bySentence.get(s.id)?.attempts ?? 0,
    })),
    words: words.map((w) => ({
      id: w.id,
      kind: "word" as const,
      text: w.word,
      translation: w.translation,
      ipa: w.ipa,
      mnPronunciation: w.mnPronunciation,
      level: w.level as CefrLevel,
      category: w.category,
      bestScore: byWord.get(w.id)?.bestScore ?? 0,
      attempts: byWord.get(w.id)?.attempts ?? 0,
      example: w.example,
      exampleTranslation: w.exampleTranslation,
    })),
  };
}
