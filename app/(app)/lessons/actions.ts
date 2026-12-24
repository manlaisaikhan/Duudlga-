"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getLessonDetail } from "@/lib/lessons";

export type CompleteLessonState = {
  ok: boolean;
  error?: string;
  xpEarned?: number;
  totalXp?: number;
  nextSlug?: string | null;
  firstTime?: boolean;
};

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** Хичээл дуусгах: LessonProgress, XP, DailyGoal, PracticeHistory-д бодитоор хадгална. */
export async function completeLesson(input: { lessonId: string; score: number }): Promise<CompleteLessonState> {
  const user = await requireUser();
  const lessonId = String(input.lessonId ?? "");
  if (!lessonId) return { ok: false, error: "Хичээл олдсонгүй." };
  const score = Math.max(0, Math.min(100, Math.round(Number(input.score) || 0)));

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, slug: true, title: true, level: true, xp: true, language: true },
  });
  if (!lesson) return { ok: false, error: "Хичээл олдсонгүй." };

  const detail = await getLessonDetail(user.id, lesson.slug);
  if (!detail) return { ok: false, error: "Хичээл олдсонгүй." };
  if (detail.locked) return { ok: false, error: "Энэ хичээл түгжигдсэн байна. Эхлээд өмнөх хичээлээ дуусгана уу." };

  const existing = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    select: { id: true, score: true },
  });
  const firstTime = !existing;
  const xpEarned = firstTime ? lesson.xp : 5;
  const today = new Date(`${dayKey(new Date())}T00:00:00.000Z`);

  try {
    await prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.lessonProgress.update({
          where: { id: existing.id },
          data: { score: Math.max(existing.score, score), xpEarned: { increment: xpEarned } },
        });
      } else {
        await tx.lessonProgress.create({
          data: { userId: user.id, lessonId: lesson.id, score, xpEarned },
        });
      }

      await tx.practiceHistory.create({
        data: {
          userId: user.id,
          type: "DAILY_CHALLENGE",
          targetText: `Хичээл: ${lesson.title}`.slice(0, 200),
          score,
        },
      });

      await tx.dailyGoal.upsert({
        where: { userId_date: { userId: user.id, date: today } },
        create: { userId: user.id, date: today, completed: 1, xpEarned },
        update: { completed: { increment: 1 }, xpEarned: { increment: xpEarned } },
      });

      await tx.user.update({ where: { id: user.id }, data: { xp: { increment: xpEarned } } });
    });

    revalidatePath("/dashboard");
    revalidatePath("/lessons");
    revalidatePath(`/lessons/${lesson.slug}`);

    const updated = await prisma.user.findUnique({ where: { id: user.id }, select: { xp: true } });
    return {
      ok: true,
      xpEarned,
      totalXp: updated?.xp ?? 0,
      nextSlug: detail.nextSlug,
      firstTime,
    };
  } catch {
    return { ok: false, error: "Хичээлийн үр дүнг хадгалж чадсангүй. Дахин оролдоно уу." };
  }
}
