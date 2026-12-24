import "server-only";

import { prisma } from "@/lib/db";
import type { LessonExercise, LessonSummary } from "@/lib/lesson-types";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/levels";
import type { Language } from "@/lib/languages";

export const LESSON_LANGUAGE = "ENGLISH" as const;

export type LessonGroup = {
  level: CefrLevel;
  lessons: LessonSummary[];
  completedCount: number;
  total: number;
};

const LEVEL_ORDER = CEFR_LEVELS.map((l) => l.id);

export async function getLessonsForUser(userId: string, language: Language): Promise<LessonGroup[]> {
  if (language !== LESSON_LANGUAGE) return [];

  const [lessons, progress] = await Promise.all([
    prisma.lesson.findMany({
      where: { language: LESSON_LANGUAGE },
      orderBy: [{ order: "asc" }],
      select: { id: true, slug: true, title: true, description: true, level: true, type: true, order: true, xp: true },
    }),
    prisma.lessonProgress.findMany({
      where: { userId },
      select: { lessonId: true, score: true },
    }),
  ]);

  const progressMap = new Map(progress.map((p) => [p.lessonId, p.score]));

  const groups: LessonGroup[] = [];
  for (const level of LEVEL_ORDER) {
    const levelLessons = lessons
      .filter((lesson) => lesson.level === level)
      .sort((a, b) => a.order - b.order);
    if (!levelLessons.length) continue;

    let previousDone = true;
    const summaries: LessonSummary[] = levelLessons.map((lesson) => {
      const completed = progressMap.has(lesson.id);
      const locked = !previousDone;
      previousDone = previousDone && completed;
      return {
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        description: lesson.description,
        level: lesson.level,
        type: lesson.type,
        order: lesson.order,
        xp: lesson.xp,
        locked,
        completed,
        bestScore: progressMap.get(lesson.id) ?? 0,
      };
    });

    groups.push({
      level,
      lessons: summaries,
      completedCount: summaries.filter((l) => l.completed).length,
      total: summaries.length,
    });
  }

  return groups;
}

export type LessonDetail = {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: CefrLevel;
  type: string;
  xp: number;
  exercises: LessonExercise[];
  completed: boolean;
  bestScore: number;
  locked: boolean;
  nextSlug: string | null;
};

export async function getLessonDetail(userId: string, slug: string): Promise<LessonDetail | null> {
  const lesson = await prisma.lesson.findFirst({
    where: { slug, language: LESSON_LANGUAGE },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      level: true,
      type: true,
      order: true,
      xp: true,
      exercises: true,
    },
  });
  if (!lesson) return null;

  const sameLevel = await prisma.lesson.findMany({
    where: { language: LESSON_LANGUAGE, level: lesson.level },
    orderBy: { order: "asc" },
    select: { id: true, slug: true, order: true },
  });
  const progress = await prisma.lessonProgress.findMany({
    where: { userId, lessonId: { in: sameLevel.map((l) => l.id) } },
    select: { lessonId: true, score: true },
  });
  const progressMap = new Map(progress.map((p) => [p.lessonId, p.score]));

  const earlier = sameLevel.filter((l) => l.order < lesson.order);
  const locked = earlier.some((l) => !progressMap.has(l.id));

  let nextSlug: string | null = null;
  const nextInLevel = sameLevel.find((l) => l.order > lesson.order);
  if (nextInLevel) {
    nextSlug = nextInLevel.slug;
  } else {
    const nextLevelIndex = LEVEL_ORDER.indexOf(lesson.level as CefrLevel) + 1;
    if (nextLevelIndex < LEVEL_ORDER.length) {
      const nextLevelLesson = await prisma.lesson.findFirst({
        where: { language: LESSON_LANGUAGE, level: LEVEL_ORDER[nextLevelIndex] },
        orderBy: { order: "asc" },
        select: { slug: true },
      });
      nextSlug = nextLevelLesson?.slug ?? null;
    }
  }

  return {
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    description: lesson.description,
    level: lesson.level,
    type: lesson.type,
    xp: lesson.xp,
    exercises: (Array.isArray(lesson.exercises) ? lesson.exercises : []) as LessonExercise[],
    completed: progressMap.has(lesson.id),
    bestScore: progressMap.get(lesson.id) ?? 0,
    locked,
    nextSlug,
  };
}
