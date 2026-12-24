import "server-only";

import { prisma } from "@/lib/db";
import { getPersonalWords } from "@/lib/personal-words";
import type { CefrLevel } from "@/lib/levels";
import type { Language } from "@/lib/languages";

export type BankItem = { text: string; translation: string };

export type PronunciationBank = {
  words: BankItem[];
  sentences: BankItem[];
};

function dedupe(items: BankItem[]): BankItem[] {
  const seen = new Set<string>();
  const list: BankItem[] = [];
  for (const item of items) {
    const key = item.text.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    list.push({ text: item.text, translation: item.translation });
  }
  return list;
}

/** Дуудлага шалгах хуудсанд сонгох боломжтой үг, өгүүлбэрийн сан. */
export async function getPronunciationBank(
  userId: string,
  level: CefrLevel,
  language: Language,
): Promise<PronunciationBank> {
  const [personal, vocab, allSentences] = await Promise.all([
    getPersonalWords(userId),
    prisma.vocabulary.findMany({
      where: { language, level },
      orderBy: { word: "asc" },
      take: 40,
      select: { word: true, translation: true },
    }),
    prisma.sentence.findMany({
      where: { language },
      orderBy: { text: "asc" },
      take: 80,
      select: { text: true, translation: true, level: true },
    }),
  ]);

  const sentences = [...allSentences]
    .sort((a, b) => Number(b.level === level) - Number(a.level === level))
    .slice(0, 30)
    .map((s) => ({ text: s.text, translation: s.translation }));

  return {
    words: dedupe([
      ...personal.slice(0, 60).map((p) => ({ text: p.word, translation: p.translation })),
      ...vocab.map((w) => ({ text: w.word, translation: w.translation })),
    ]).slice(0, 60),
    sentences: dedupe(sentences),
  };
}
