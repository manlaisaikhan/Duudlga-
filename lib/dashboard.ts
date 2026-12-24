import "server-only";

import { prisma } from "@/lib/db";
import { getLessonsForUser } from "@/lib/lessons";
import type { CefrLevel } from "@/lib/levels";
import type { Language } from "@/lib/languages";

export type WeeklyPoint = { day: string; count: number; avg: number };

export type DashboardData = {
  level: CefrLevel | null;
  language: Language;
  xp: number;
  totalPractices: number;
  sentencePractices: number;
  learnedWords: number;
  personalWords: number;
  averageScore: number;
  pronunciationAvg: number;
  speakingSeconds: number;
  streak: number;
  weekly: WeeklyPoint[];
  weakest: { text: string; avg: number; attempts: number }[];
  recent: { id: string; text: string; score: number; type: string; createdAt: Date }[];
  recentLessons: { id: string; title: string; type: string; level: string; score: number; completedAt: Date }[];
  nextLesson: { slug: string; title: string; description: string; level: string; type: string; xp: number } | null;
  todayPractices: number;
  dailyGoal: number;
  dailyCompleted: number;
  lessonDone: number;
  lessonTotal: number;
  progressPercent: number;
};

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 6);

  const [aggregate, sentencePractices, learnedWords, personalLearned, recent, grouped, history, goals, user, pronAvg, speaking, recentLessons] =
    await Promise.all([
      prisma.practiceHistory.aggregate({ where: { userId }, _count: true, _avg: { score: true } }),
      prisma.practiceHistory.count({ where: { userId, type: "SENTENCE" } }),
      prisma.userProgress.count({ where: { userId, learned: true } }),
      prisma.personalWord.count({ where: { userId, learned: true } }),
      prisma.practiceHistory.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, targetText: true, score: true, type: true, createdAt: true },
      }),
      prisma.practiceHistory.groupBy({
        by: ["targetText"],
        where: { userId },
        _avg: { score: true },
        _count: { _all: true },
        orderBy: { _avg: { score: "asc" } },
        take: 20,
      }),
      prisma.practiceHistory.findMany({
        where: { userId, createdAt: { gte: since } },
        select: { score: true, createdAt: true },
      }),
      prisma.dailyGoal.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        take: 60,
        select: { date: true, completed: true, target: true },
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { dailyGoal: true, level: true, language: true, xp: true } }),
      prisma.pronunciationResult.aggregate({ where: { userId }, _avg: { overall: true } }),
      prisma.practiceHistory.aggregate({ where: { userId, durationMs: { not: null } }, _sum: { durationMs: true } }),
      prisma.lessonProgress.findMany({
        where: { userId },
        orderBy: { completedAt: "desc" },
        take: 4,
        select: {
          id: true,
          score: true,
          completedAt: true,
          lesson: { select: { title: true, type: true, level: true } },
        },
      }),
    ]);

  const buckets = new Map<string, { count: number; sum: number }>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    buckets.set(dayKey(d), { count: 0, sum: 0 });
  }
  for (const item of history) {
    const key = dayKey(item.createdAt);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.count += 1;
      bucket.sum += item.score;
    }
  }
  const weekly: WeeklyPoint[] = [...buckets.entries()].map(([day, b]) => ({
    day,
    count: b.count,
    avg: b.count ? Math.round(b.sum / b.count) : 0,
  }));

  const goalDays = new Set(goals.filter((g) => g.completed > 0).map((g) => dayKey(g.date)));
  let streak = 0;
  const cursor = new Date();
  cursor.setUTCHours(0, 0, 0, 0);
  if (!goalDays.has(dayKey(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (goalDays.has(dayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const today = dayKey(new Date());
  const todayGoal = goals.find((g) => dayKey(g.date) === today);
  const level = (user?.level ?? null) as CefrLevel | null;
  const language = (user?.language ?? "ENGLISH") as Language;

  const groups = await getLessonsForUser(userId, language);
  const currentGroup = groups.find((g) => g.level === level);
  const nextLessonSummary =
    currentGroup?.lessons.find((l) => !l.completed && !l.locked) ??
    groups.flatMap((g) => g.lessons).find((l) => !l.completed && !l.locked) ??
    null;
  const lessonDone = currentGroup?.completedCount ?? 0;
  const lessonTotal = currentGroup?.total ?? 0;

  return {
    level,
    language,
    xp: user?.xp ?? 0,
    totalPractices: aggregate._count,
    sentencePractices,
    learnedWords: learnedWords + personalLearned,
    personalWords: personalLearned,
    averageScore: Math.round(aggregate._avg.score ?? 0),
    pronunciationAvg: Math.round(pronAvg._avg.overall ?? 0),
    speakingSeconds: Math.round((speaking._sum.durationMs ?? 0) / 1000),
    streak,
    weekly,
    weakest: grouped.slice(0, 5).map((g) => ({
      text: g.targetText,
      avg: Math.round(g._avg.score ?? 0),
      attempts: g._count._all,
    })),
    recent: recent.map((item) => ({
      id: item.id,
      text: item.targetText,
      score: item.score,
      type: item.type,
      createdAt: item.createdAt,
    })),
    recentLessons: recentLessons.map((row) => ({
      id: row.id,
      title: row.lesson.title,
      type: row.lesson.type,
      level: row.lesson.level,
      score: row.score,
      completedAt: row.completedAt,
    })),
    nextLesson: nextLessonSummary
      ? {
          slug: nextLessonSummary.slug,
          title: nextLessonSummary.title,
          description: nextLessonSummary.description,
          level: nextLessonSummary.level,
          type: nextLessonSummary.type,
          xp: nextLessonSummary.xp,
        }
      : null,
    todayPractices: weekly.find((w) => w.day === today)?.count ?? 0,
    dailyGoal: todayGoal?.target ?? user?.dailyGoal ?? 10,
    dailyCompleted: todayGoal?.completed ?? 0,
    lessonDone,
    lessonTotal,
    progressPercent: lessonTotal ? Math.round((lessonDone / lessonTotal) * 100) : 0,
  };
}
