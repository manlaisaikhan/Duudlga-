import { prisma } from "@/lib/db";

export type WeeklyPoint = { day: string; count: number; avg: number };

export type DashboardData = {
  totalPractices: number;
  sentencePractices: number;
  learnedWords: number;
  averageScore: number;
  streak: number;
  weekly: WeeklyPoint[];
  weakest: { text: string; avg: number; attempts: number }[];
  recent: { id: string; text: string; score: number; type: string; createdAt: Date }[];
  todayPractices: number;
  dailyGoal: number;
  dailyCompleted: number;
};

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 6);

  const [aggregate, sentencePractices, learnedWords, recent, grouped, history, goals, user] = await Promise.all([
    prisma.practiceHistory.aggregate({ where: { userId }, _count: true, _avg: { score: true } }),
    prisma.practiceHistory.count({ where: { userId, type: "SENTENCE" } }),
    prisma.userProgress.count({ where: { userId, learned: true } }),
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
    prisma.user.findUnique({ where: { id: userId }, select: { dailyGoal: true } }),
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

  return {
    totalPractices: aggregate._count,
    sentencePractices,
    learnedWords,
    averageScore: Math.round(aggregate._avg.score ?? 0),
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
    todayPractices: weekly.find((w) => w.day === today)?.count ?? 0,
    dailyGoal: todayGoal?.target ?? user?.dailyGoal ?? 10,
    dailyCompleted: todayGoal?.completed ?? 0,
  };
}
