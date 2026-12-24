"use client";

import { averageScore, streakDays, todayAttempts, type ProgressData } from "@/lib/storage";

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="soft p-4">
      <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold text-[#6ec1ff]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default function ProgressView({ data }: { data: ProgressData }) {
  const today = todayAttempts(data);
  const total = data.attempts.length;
  const correct = data.attempts.filter((a) => a.score >= 70).length;

  const byWord = new Map<string, { text: string; sum: number; count: number }>();
  for (const a of data.attempts) {
    const entry = byWord.get(a.wordId) ?? { text: a.text, sum: 0, count: 0 };
    entry.sum += a.score;
    entry.count += 1;
    byWord.set(a.wordId, entry);
  }
  const weak = [...byWord.values()]
    .map((w) => ({ text: w.text, avg: Math.round(w.sum / w.count) }))
    .filter((w) => w.avg < 80)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 6);

  const recent = [...data.attempts].reverse().slice(0, 8);

  return (
    <section className="mx-auto max-w-4xl">
      <h2 className="text-2xl font-bold">Ахиц</h2>
      <p className="mt-1 text-sm text-slate-400">Бүх мэдээлэл таны хөтөч дотор хадгалагдана.</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Өнөөдөр" value={today.length} hint="давтсан үг" />
        <Stat label="Нийт" value={total} hint="оролдлого" />
        <Stat label="Дундаж оноо" value={averageScore(data)} hint="бүх оролдлогоор" />
        <Stat label="Streak" value={`${streakDays(data)} өдөр`} hint="дараалсан өдөр" />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Stat label="Зөв дуудсан" value={`${correct}/${total}`} hint="70-аас дээш оноотой" />
        <Stat label="XP" value={data.xp} hint="онооноос хуримтлагдана" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-semibold">Анхаарах үгс</h3>
          {weak.length ? (
            <ul className="mt-3 space-y-2">
              {weak.map((w) => (
                <li key={w.text} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
                  <span>{w.text}</span>
                  <span className="font-semibold text-amber-300">{w.avg}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-400">Одоогоор сул үг байхгүй. Дасгалаа үргэлжлүүлээрэй.</p>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold">Сүүлийн оролдлого</h3>
          {recent.length ? (
            <ul className="mt-3 space-y-2">
              {recent.map((a) => (
                <li
                  key={`${a.wordId}-${a.ts}`}
                  className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm"
                >
                  <span className="truncate pr-3">{a.text}</span>
                  <span className={a.score >= 70 ? "font-semibold text-emerald-300" : "font-semibold text-rose-300"}>
                    {a.score}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-400">Одоогоор оролдлого байхгүй.</p>
          )}
        </div>
      </div>
    </section>
  );
}
