import type { Level } from "./types";

export type Attempt = {
  wordId: string;
  text: string;
  level: string;
  score: number;
  ts: number;
};

export type ProgressData = {
  attempts: Attempt[];
  xp: number;
};

const KEY = "duudlga.progress.v1";
const LEVEL_KEY = "duudlga.level.v1";

const empty: ProgressData = { attempts: [], xp: 0 };

export function loadProgress(): ProgressData {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as ProgressData;
    if (!Array.isArray(parsed.attempts)) return empty;
    return { attempts: parsed.attempts.slice(-500), xp: parsed.xp ?? 0 };
  } catch {
    return empty;
  }
}

function save(data: ProgressData) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(data));
}

export function addAttempt(a: Omit<Attempt, "ts"> & { ts?: number }): ProgressData {
  const data = loadProgress();
  const attempt: Attempt = { ...a, ts: a.ts ?? Date.now() };
  data.attempts.push(attempt);
  data.xp += Math.round(attempt.score / 10);
  save(data);
  return data;
}

export function addXp(points: number): ProgressData {
  const data = loadProgress();
  data.xp += points;
  save(data);
  return data;
}

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function todayAttempts(data: ProgressData): Attempt[] {
  const today = dayKey(Date.now());
  return data.attempts.filter((a) => dayKey(a.ts) === today);
}

export function streakDays(data: ProgressData): number {
  const days = new Set(data.attempts.map((a) => dayKey(a.ts)));
  let streak = 0;
  const cursor = new Date();
  for (;;) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth() + 1}-${cursor.getDate()}`;
    if (days.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function averageScore(data: ProgressData): number {
  if (!data.attempts.length) return 0;
  const sum = data.attempts.reduce((acc, a) => acc + a.score, 0);
  return Math.round(sum / data.attempts.length);
}

export function saveLevel(level: Level) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LEVEL_KEY, level);
}

export function loadLevel(): Level {
  if (typeof window === "undefined") return "beginner";
  const raw = window.localStorage.getItem(LEVEL_KEY);
  if (raw === "beginner" || raw === "intermediate" || raw === "advanced" || raw === "custom") return raw;
  return "beginner";
}
