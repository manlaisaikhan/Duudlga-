import { prisma } from "@/lib/db";
import type { SeedCategory, SeedLevel } from "@/lib/vocab-data";
import type { Language } from "@/lib/languages";

export type VocabularyItem = {
  id: string;
  word: string;
  ipa: string | null;
  mnPronunciation: string | null;
  translation: string;
  definition: string;
  example: string;
  exampleTranslation: string;
  syllableBreakdown: string | null;
  stressNote: string | null;
  level: SeedLevel;
  category: SeedCategory;
  favorite: boolean;
  learned: boolean;
  bestScore: number;
};

export async function getVocabularyForUser(userId: string, language: Language = "ENGLISH"): Promise<VocabularyItem[]> {
  const [words, favorites, progress] = await Promise.all([
    prisma.vocabulary.findMany({ where: { language }, orderBy: [{ level: "asc" }, { word: "asc" }] }),
    prisma.favoriteWord.findMany({ where: { userId }, select: { vocabularyId: true } }),
    prisma.userProgress.findMany({
      where: { userId, vocabularyId: { not: null } },
      select: { vocabularyId: true, learned: true, bestScore: true },
    }),
  ]);

  const favoriteIds = new Set(favorites.map((f) => f.vocabularyId));
  const progressById = new Map(progress.filter((p) => p.vocabularyId).map((p) => [p.vocabularyId as string, p]));

  return words.map((word) => ({
    id: word.id,
    word: word.word,
    ipa: word.ipa,
    mnPronunciation: word.mnPronunciation,
    translation: word.translation,
    definition: word.definition,
    example: word.example,
    exampleTranslation: word.exampleTranslation,
    syllableBreakdown: word.syllableBreakdown,
    stressNote: word.stressNote,
    level: word.level,
    category: word.category,
    favorite: favoriteIds.has(word.id),
    learned: progressById.get(word.id)?.learned ?? false,
    bestScore: progressById.get(word.id)?.bestScore ?? 0,
  }));
}

export async function countVocabulary() {
  return prisma.vocabulary.count();
}
