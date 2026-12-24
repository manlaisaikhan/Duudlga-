"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

export type AddWordState = { ok: boolean; message?: string };

function clean(value: unknown, max: number): string {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}

/** Хувийн үг нэмэх (гар аргаар эсвэл AI ярианаас). */
export async function addPersonalWord(input: {
  word?: string;
  translation?: string;
  definition?: string;
  example?: string;
  exampleTranslation?: string;
  ipa?: string;
  source?: string;
}): Promise<AddWordState> {
  const user = await requireUser();
  const word = clean(input.word, 120);
  const translation = clean(input.translation, 240);
  if (!word) return { ok: false, message: "Үг хоосон байна." };
  if (!translation) return { ok: false, message: "Монгол орчуулгаа оруулна уу." };

  const existing = await prisma.personalWord.findUnique({
    where: { userId_word: { userId: user.id, word } },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, message: `«${word}» үг таны үгийн санд аль хэдийн байна.` };
  }

  try {
    await prisma.personalWord.create({
      data: {
        userId: user.id,
        word,
        translation,
        definition: clean(input.definition, 400) || null,
        example: clean(input.example, 400) || null,
        exampleTranslation: clean(input.exampleTranslation, 400) || null,
        ipa: clean(input.ipa, 120) || null,
        source: clean(input.source, 20) || "manual",
      },
    });
    revalidatePath("/vocabulary");
    return { ok: true, message: `«${word}» үгийн санд нэмэгдлээ.` };
  } catch {
    return { ok: false, message: "Үгийг хадгалж чадсангүй. Дахин оролдоно уу." };
  }
}

export async function updatePersonalWord(input: {
  id: string;
  translation?: string;
  definition?: string;
  example?: string;
  exampleTranslation?: string;
}): Promise<AddWordState> {
  const user = await requireUser();
  const word = await prisma.personalWord.findFirst({ where: { id: input.id, userId: user.id }, select: { id: true } });
  if (!word) return { ok: false, message: "Үг олдсонгүй." };
  const translation = clean(input.translation, 240);
  if (!translation) return { ok: false, message: "Монгол орчуулгаа оруулна уу." };
  await prisma.personalWord.update({
    where: { id: word.id },
    data: {
      translation,
      definition: clean(input.definition, 400) || null,
      example: clean(input.example, 400) || null,
      exampleTranslation: clean(input.exampleTranslation, 400) || null,
    },
  });
  revalidatePath("/vocabulary");
  return { ok: true, message: "Хадгалагдлаа." };
}

export async function deletePersonalWord(id: string): Promise<AddWordState> {
  const user = await requireUser();
  const word = await prisma.personalWord.findFirst({ where: { id, userId: user.id }, select: { id: true } });
  if (!word) return { ok: false, message: "Үг олдсонгүй." };
  await prisma.personalWord.delete({ where: { id: word.id } });
  revalidatePath("/vocabulary");
  return { ok: true };
}

export async function togglePersonalLearned(id: string): Promise<AddWordState> {
  const user = await requireUser();
  const word = await prisma.personalWord.findFirst({
    where: { id, userId: user.id },
    select: { id: true, learned: true },
  });
  if (!word) return { ok: false, message: "Үг олдсонгүй." };
  await prisma.personalWord.update({
    where: { id: word.id },
    data: { learned: !word.learned, needsReview: word.learned },
  });
  revalidatePath("/vocabulary");
  return { ok: true };
}

export async function togglePersonalFavorite(id: string): Promise<AddWordState> {
  const user = await requireUser();
  const word = await prisma.personalWord.findFirst({
    where: { id, userId: user.id },
    select: { id: true, favorite: true },
  });
  if (!word) return { ok: false, message: "Үг олдсонгүй." };
  await prisma.personalWord.update({ where: { id: word.id }, data: { favorite: !word.favorite } });
  revalidatePath("/vocabulary");
  return { ok: true };
}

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
