import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { getDashboardData } from "@/lib/dashboard";
import { levelInfo } from "@/lib/levels";
import { geminiConfigured } from "@/lib/gemini";
import { LESSON_TYPE_INFO } from "@/lib/lesson-types";
import CoachCard from "@/components/dashboard/CoachCard";

export const metadata = { title: "Хяналт · Duudlga" };
export const dynamic = "force-dynamic";

function formatSpeaking(seconds: number) {
  if (seconds < 60) return `${seconds} сек`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} мин`;
  return `${Math.floor(minutes / 60)} ц ${minutes % 60} мин`;
}

function StatCard({
  icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: string;
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
}) {
  return (
    <div className="card p-4 transition hover:-translate-y-0.5">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-[var(--ink-subtle)]">{label}</p>
        <span aria-hidden className="text-base">
          {icon}
        </span>
      </div>
      <p className={`mt-1 text-2xl font-black sm:text-3xl ${accent ?? "text-[var(--accent)]"}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--ink-subtle)]">{hint}</p> : null}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const data = await getDashboardData(user.id);
  const info = levelInfo(user.level);
  const maxCount = Math.max(1, ...data.weekly.map((w) => w.count));
  const goalPct = Math.min(100, Math.round((data.dailyCompleted / Math.max(1, data.dailyGoal)) * 100));
  const nextType = data.nextLesson ? (LESSON_TYPE_INFO[data.nextLesson.type] ?? { label: data.nextLesson.type, icon: "📘" }) : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">Өнөөдрийн хяналт</span>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Сайн уу, {user.name?.split(" ")[0] ?? "найз"} 👋</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">Бодит дасгалын үр дүнгээр таны ахиц, дараагийн алхам харагдана.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-white/5 text-[var(--ink-muted)]">
            {info ? `${info.name} · ${info.title}` : "Түвшин сонгоогүй"}
          </span>
          <span className="chip bg-amber-500/15 text-amber-300">⚡ {data.xp} XP</span>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="card relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-[#3d7dff]/25 blur-3xl" />
          <div className="relative space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Өдрийн зорилго ба ахиц</h2>
              <span className="text-xs text-[var(--ink-subtle)]">
                {data.dailyCompleted} / {data.dailyGoal} дасгал
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7c8cff] to-[#6ec1ff] transition-all duration-500"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="soft p-3">
                <p className="text-xs text-[var(--ink-subtle)]">Хичээлийн ахиц ({data.level})</p>
                <p className="mt-1 text-2xl font-black">
                  {data.lessonDone}
                  <span className="text-base font-semibold text-[var(--ink-subtle)]"> / {data.lessonTotal}</span>
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-emerald-400/80" style={{ width: `${data.progressPercent}%` }} />
                </div>
                <p className="mt-1 text-xs text-[var(--ink-subtle)]">{data.progressPercent}% дууссан</p>
              </div>
              <div className="soft p-3">
                <p className="text-xs text-[var(--ink-subtle)]">Өнөөдрийн оролдлого</p>
                <p className="mt-1 text-2xl font-black">{data.todayPractices}</p>
                <p className="mt-1 text-xs text-[var(--ink-subtle)]">
                  {goalPct >= 100 ? "🎉 Өдрийн зорилго биеллээ!" : `${data.dailyGoal - data.dailyCompleted} дасгал үлдсэн`}
                </p>
              </div>
            </div>
            {data.nextLesson && nextType ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent)]/10 p-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
                    {nextType.icon} Дараагийн хичээл · +{data.nextLesson.xp} XP
                  </p>
                  <p className="mt-1 font-bold">{data.nextLesson.title}</p>
                  <p className="text-xs text-[var(--ink-muted)]">{data.nextLesson.description}</p>
                </div>
                <Link href={`/lessons/${data.nextLesson.slug}`} className="btn btn-primary !px-4 !py-2 text-sm">
                  Эхлэх →
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                <p className="text-sm font-semibold text-emerald-200">
                  🎉 {data.level} түвшний бүх хичээлийг дуусгасан байна. Давтах эсвэл AI багштай ярилцаарай.
                </p>
                <Link href="/conversation" className="btn btn-primary !px-4 !py-2 text-sm">
                  AI-тай ярих
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 content-start">
          <StatCard icon="⚡" label="Нийт XP" value={data.xp} hint="дасгал, хичээлээс цуглуулсан" accent="text-amber-300" />
          <StatCard icon="🔥" label="Daily Streak" value={`${data.streak} өдөр`} hint="зорилго биелүүлсэн дараалсан өдөр" accent="text-rose-300" />
          <StatCard icon="📚" label="Сурсан үг" value={data.learnedWords} hint="үгийн сан + хувийн үгс" accent="text-emerald-300" />
          <StatCard icon="🎙" label="Ярьсан хугацаа" value={formatSpeaking(data.speakingSeconds)} hint="дуудлагын дасгалын нийт хугацаа" accent="text-[var(--accent)]" />
        </div>
      </section>

      <CoachCard configured={geminiConfigured} />

      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard icon="🎯" label="Дуудлагын дундаж" value={data.pronunciationAvg || "—"} hint="бүх дуудлагын үнэлгээний дундаж" />
        <StatCard icon="📈" label="Ерөнхий дундаж оноо" value={data.averageScore || "—"} hint="бүх дасгалын дундаж" />
        <StatCard icon="🗣" label="Давтсан өгүүлбэр" value={data.sentencePractices} hint="бүтэн өгүүлбэрийн оролдлого" />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Долоо хоногийн ахиц</h2>
            <span className="text-xs text-[var(--ink-subtle)]">оролдлогын тоо</span>
          </div>
          {data.totalPractices === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-[var(--line)] p-8 text-center">
              <p className="text-sm text-[var(--ink-muted)]">Одоогоор оролдлого байхгүй байна.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link href="/lessons" className="btn btn-primary !px-4 !py-2 text-sm">
                  Эхний хичээлээ хийх
                </Link>
                <Link href="/conversation" className="btn btn-ghost !px-4 !py-2 text-sm">
                  AI багштай ярих
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex h-44 items-end gap-2">
              {data.weekly.map((point) => (
                <div key={point.day} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-36 w-full items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-[#3d7dff] to-[#8b9dff] transition-all"
                      style={{ height: `${Math.max(4, (point.count / maxCount) * 100)}%` }}
                      title={`${point.count} оролдлого · дундаж ${point.avg}`}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--ink-subtle)]">{point.day.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Хамгийн их алддаг үгс</h2>
            <Link href="/practice" className="text-xs text-[var(--accent)] hover:underline">
              Дасгал руу →
            </Link>
          </div>
          {data.weakest.length ? (
            <ul className="mt-3 space-y-2">
              {data.weakest.map((w) => (
                <li key={w.text} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{w.text}</span>
                  <span className="text-xs text-[var(--ink-subtle)]">{w.attempts}x</span>
                  <span className={`font-semibold ${w.avg >= 70 ? "text-emerald-300" : "text-amber-300"}`}>{w.avg}</span>
                  <Link
                    href={
                      /^\S+$/.test(w.text)
                        ? `/pronunciation?mode=word&text=${encodeURIComponent(w.text)}`
                        : `/pronunciation?mode=sentence&text=${encodeURIComponent(w.text)}`
                    }
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                    title="Дуудлагыг шалгах"
                  >
                    🎯
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[var(--ink-subtle)]">Дасгал хийсний дараа энд харагдана.</p>
          )}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Сүүлийн хичээлүүд</h2>
            <Link href="/lessons" className="text-xs text-[var(--accent)] hover:underline">
              Бүгд →
            </Link>
          </div>
          {data.recentLessons.length ? (
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {data.recentLessons.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span aria-hidden>{LESSON_TYPE_INFO[item.type]?.icon ?? "📘"}</span>
                    <span className="truncate">{item.title}</span>
                  </span>
                  <span className={item.score >= 70 ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>
                    {item.score}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[var(--ink-subtle)]">Одоогоор дуусгасан хичээл байхгүй.</p>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold">Сүүлийн дасгалууд</h2>
          {data.recent.length ? (
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {data.recent.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="truncate pr-3">{item.text}</span>
                  <span className={item.score >= 70 ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>
                    {item.score}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--ink-subtle)]">
              Одоогоор бүртгэгдсэн дасгал байхгүй. Дасгал хийсний дараа энд харагдана.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
