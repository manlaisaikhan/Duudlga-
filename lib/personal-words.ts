import "server-only";

import { prisma } from "@/lib/db";

export type PersonalWordItem = {
  id: string;
  word: string;
  translation: string;
  definition: string | null;
  example: string | null;
  exampleTranslation: string | null;
  ipa: string | null;
  source: string;
  learned: boolean;
  favorite: boolean;
  needsReview: boolean;
  bestScore: number;
  createdAt: Date;
};

export async function getPersonalWords(userId: string): Promise<PersonalWordItem[]> {
  const rows = await prisma.personalWord.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      word: true,
      translation: true,
      definition: true,
      example: true,
      exampleTranslation: true,
      ipa: true,
      source: true,
      learned: true,
      favorite: true,
      needsReview: true,
      bestScore: true,
      createdAt: true,
    },
  });
  return rows;
}
