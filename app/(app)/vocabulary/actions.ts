"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

export async function toggleFavorite(vocabularyId: string) {
  const user = await requireUser();
  const word = await prisma.vocabulary.findUnique({ where: { id: vocabularyId }, select: { id: true } });
  if (!word) throw new Error("Үг олдсонгүй.");

  const existing = await prisma.favoriteWord.findUnique({
    where: { userId_vocabularyId: { userId: user.id, vocabularyId } },
  });

  if (existing) {
    await prisma.favoriteWord.delete({ where: { id: existing.id } });
  } else {
    await prisma.favoriteWord.create({ data: { userId: user.id, vocabularyId } });
  }

  revalidatePath("/vocabulary");
}

export async function toggleLearned(vocabularyId: string) {
  const user = await requireUser();
  const word = await prisma.vocabulary.findUnique({ where: { id: vocabularyId }, select: { id: true } });
  if (!word) throw new Error("Үг олдсонгүй.");

  const existing = await prisma.userProgress.findUnique({
    where: { userId_vocabularyId: { userId: user.id, vocabularyId } },
  });

  if (existing) {
    await prisma.userProgress.update({
      where: { id: existing.id },
      data: { learned: !existing.learned, lastPracticedAt: new Date() },
    });
  } else {
    await prisma.userProgress.create({
      data: { userId: user.id, vocabularyId, learned: true, lastPracticedAt: new Date() },
    });
  }

  revalidatePath("/vocabulary");
}
