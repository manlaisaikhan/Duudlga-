import "server-only";

import { prisma } from "@/lib/db";

export type SaveInput = {
  userId: string;
  kind: "word" | "sentence";
  elementId: string | null;
  text: string;
  transcript: string;
  overall: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  pronunciation: number;
  words: unknown;
  phonemes: unknown;
  feedback: string[];
  provider: string;
  durationMs?: number | null;
};

const XP_PER_PRACTICE = 5;

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** Дасгалын үр дүнг PracticeHistory, PronunciationResult, UserProgress, DailyGoal-д бичнэ. */
export async function savePracticeResult(input: SaveInput) {
  const score = Math.max(0, Math.min(100, Math.round(input.overall)));
  const today = new Date(`${dayKey(new Date())}T00:00:00.000Z`);

  const practice = await prisma.practiceHistory.create({
    data: {
      userId: input.userId,
      vocabularyId: input.kind === "word" ? input.elementId : null,
      sentenceId: input.kind === "sentence" ? input.elementId : null,
      type: input.kind === "word" ? "WORD" : "SENTENCE",
      targetText: input.text,
      score,
      durationMs:
        typeof input.durationMs === "number" && input.durationMs > 0
          ? Math.min(600000, Math.round(input.durationMs))
          : null,
    },
  });

  const [pronunciation] = await Promise.all([
    prisma.pronunciationResult.create({
      data: {
        userId: input.userId,
        practiceId: practice.id,
        vocabularyId: input.kind === "word" ? input.elementId : null,
        sentenceId: input.kind === "sentence" ? input.elementId : null,
        targetText: input.text,
        transcript: input.transcript,
        overall: score,
        accuracy: Math.round(input.accuracy),
        fluency: Math.round(input.fluency),
        completeness: Math.round(input.completeness),
        pronunciation: Math.round(input.pronunciation),
        words: input.words as never,
        phonemes: input.phonemes as never,
        feedback: input.feedback,
        provider: input.provider,
      },
    }),
    prisma.dailyGoal.upsert({
      where: { userId_date: { userId: input.userId, date: today } },
      create: { userId: input.userId, date: today, completed: 1, xpEarned: XP_PER_PRACTICE },
      update: { completed: { increment: 1 }, xpEarned: { increment: XP_PER_PRACTICE } },
    }),
    prisma.user.update({ where: { id: input.userId }, data: { xp: { increment: XP_PER_PRACTICE } } }),
  ]);

  if (input.elementId) {
    const where =
      input.kind === "word"
        ? { userId_vocabularyId: { userId: input.userId, vocabularyId: input.elementId } }
        : { userId_sentenceId: { userId: input.userId, sentenceId: input.elementId } };

    const existing = await prisma.userProgress.findUnique({ where });
    if (existing) {
      await prisma.userProgress.update({
        where: { id: existing.id },
        data: {
          attempts: { increment: 1 },
          bestScore: Math.max(existing.bestScore, score),
          learned: existing.learned || score >= 70,
          needsReview: score < 70,
          lastPracticedAt: new Date(),
        },
      });
    } else {
      await prisma.userProgress.create({
        data: {
          userId: input.userId,
          vocabularyId: input.kind === "word" ? input.elementId : null,
          sentenceId: input.kind === "sentence" ? input.elementId : null,
          attempts: 1,
          bestScore: score,
          learned: score >= 70,
          needsReview: score < 70,
          lastPracticedAt: new Date(),
        },
      });
    }
  }

  return { practiceId: practice.id, pronunciationId: pronunciation.id, score };
}

export type TypingSaveInput = {
  userId: string;
  kind: "word" | "sentence";
  elementId: string | null;
  text: string;
  score: number;
};

/** Бичих дасгалын оноог PracticeHistory, UserProgress, DailyGoal, XP-д хадгална. */
export async function saveTypingResult(input: TypingSaveInput) {
  const score = Math.max(0, Math.min(100, Math.round(input.score)));
  const today = new Date(`${dayKey(new Date())}T00:00:00.000Z`);
  const vocabularyId = input.kind === "word" ? input.elementId : null;
  const sentenceId = input.kind === "sentence" ? input.elementId : null;

  const practice = await prisma.practiceHistory.create({
    data: {
      userId: input.userId,
      vocabularyId,
      sentenceId,
      type: input.kind === "word" ? "WORD" : "SENTENCE",
      targetText: input.text.slice(0, 500),
      score,
    },
  });

  await Promise.all([
    prisma.dailyGoal.upsert({
      where: { userId_date: { userId: input.userId, date: today } },
      create: { userId: input.userId, date: today, completed: 1, xpEarned: XP_PER_PRACTICE },
      update: { completed: { increment: 1 }, xpEarned: { increment: XP_PER_PRACTICE } },
    }),
    prisma.user.update({ where: { id: input.userId }, data: { xp: { increment: XP_PER_PRACTICE } } }),
  ]);

  if (input.elementId) {
    const id = input.elementId;
    const where =
      input.kind === "word"
        ? { userId_vocabularyId: { userId: input.userId, vocabularyId: id } }
        : { userId_sentenceId: { userId: input.userId, sentenceId: id } };

    const existing = await prisma.userProgress.findUnique({ where });
    if (existing) {
      await prisma.userProgress.update({
        where: { id: existing.id },
        data: {
          attempts: { increment: 1 },
          bestScore: Math.max(existing.bestScore, score),
          learned: existing.learned || score >= 70,
          needsReview: score < 70,
          lastPracticedAt: new Date(),
        },
      });
    } else {
      await prisma.userProgress.create({
        data: {
          userId: input.userId,
          vocabularyId,
          sentenceId,
          attempts: 1,
          bestScore: score,
          learned: score >= 70,
          needsReview: score < 70,
          lastPracticedAt: new Date(),
        },
      });
    }
  }

  return { practiceId: practice.id, score };
}
