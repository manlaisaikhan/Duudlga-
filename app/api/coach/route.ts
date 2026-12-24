import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { geminiConfigured } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "gemini-2.5-flash";

type CoachPlan = {
  summaryMn: string;
  tips: string[];
  practiceFocus: string[];
};

function parseJson(raw: string): Record<string, unknown> | null {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

function list(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, limit);
}

/** Хэрэглэгчийн бодит суралцах мэдээлэлд үндэслэсэн хувийн AI зөвлөгөө. */
export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  if (!geminiConfigured || !process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "AI зөвлөгөө авахын тулд GEMINI_API_KEY тохируулна уу." },
      { status: 503 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { level: true, language: true, xp: true },
  });

  const [total, pronAvg, weakest, recentLessons, doneLessons, speaking] = await Promise.all([
    prisma.practiceHistory.aggregate({ where: { userId }, _count: true, _avg: { score: true } }),
    prisma.pronunciationResult.aggregate({ where: { userId }, _avg: { overall: true, accuracy: true, fluency: true } }),
    prisma.practiceHistory.groupBy({
      by: ["targetText"],
      where: { userId },
      _avg: { score: true },
      _count: { _all: true },
      orderBy: { _avg: { score: "asc" } },
      take: 6,
    }),
    prisma.lessonProgress.findMany({
      where: { userId },
      orderBy: { completedAt: "desc" },
      take: 5,
      select: { score: true, lesson: { select: { title: true, type: true, level: true } } },
    }),
    prisma.lessonProgress.count({ where: { userId } }),
    prisma.practiceHistory.aggregate({ where: { userId, durationMs: { not: null } }, _sum: { durationMs: true } }),
  ]);

  if (total._count === 0) {
    return NextResponse.json(
      { error: "Эхлээд хэдэн дасгал эсвэл хичээл хийсний дараа AI зөвлөгөө өгнө." },
      { status: 400 },
    );
  }

  const stats = {
    language: user?.language === "KOREAN" ? "Korean" : "English",
    level: user?.level ?? "A1",
    xp: user?.xp ?? 0,
    totalPractices: total._count,
    averageScore: Math.round(total._avg.score ?? 0),
    pronunciationAverage: Math.round(pronAvg._avg.overall ?? 0),
    pronunciationAccuracy: Math.round(pronAvg._avg.accuracy ?? 0),
    pronunciationFluency: Math.round(pronAvg._avg.fluency ?? 0),
    speakingMinutes: Math.round((speaking._sum.durationMs ?? 0) / 60000),
    completedLessons: doneLessons,
    weakestItems: weakest.map((w) => ({
      text: w.targetText,
      avgScore: Math.round(w._avg.score ?? 0),
      attempts: w._count._all,
    })),
    recentLessons: recentLessons.map((l) => ({
      title: l.lesson.title,
      type: l.lesson.type,
      score: l.score,
    })),
  };

  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const system = `You are Duudlga's personal learning coach for a Mongolian learner of English.
You receive real statistics from the learner's practice history. Write a short, specific coaching plan in Mongolian.
Rules:
- summaryMn: 2 sentences that name concrete facts from the stats (weakest items, pronunciation average, lesson progress).
- tips: 3 short, concrete actions the learner can do today. Each tip must refer to real numbers or weak items when possible.
- practiceFocus: up to 3 short texts (words or sentences) the learner should practice first. Pick them from weakestItems. If weakestItems is empty, use an empty array.
- Do not invent scores or activities that are not in the data.
- Do not use markdown.

Return only JSON with keys: summaryMn, tips, practiceFocus.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [{ role: "user", parts: [{ text: `Learner stats:\n${JSON.stringify(stats)}` }] }],
      config: { systemInstruction: system, responseMimeType: "application/json", temperature: 0.4 },
    });
    const parsed = parseJson(response.text ?? "");
    if (!parsed) throw new Error("AI хариуг уншиж чадсангүй.");

    const plan: CoachPlan = {
      summaryMn: String(parsed.summaryMn ?? "").trim() || "Таны дасгалын мэдээлэлд үндэслэн зөвлөгөө бэлтгэлээ.",
      tips: list(parsed.tips, 3),
      practiceFocus: list(parsed.practiceFocus, 3),
    };
    return NextResponse.json({ plan });
  } catch (error) {
    const text = error instanceof Error ? error.message : "AI алдаа";
    return NextResponse.json(
      {
        error:
          text.includes("API key") || text.includes("PERMISSION")
            ? "Gemini түлхүүр буруу эсвэл хүчингүй байна."
            : "AI зөвлөгөө гаргаж чадсангүй. Дахин оролдоно уу.",
      },
      { status: 502 },
    );
  }
}
