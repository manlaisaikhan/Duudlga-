import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { getDashboardData } from "@/lib/dashboard";
import { levelInfo } from "@/lib/levels";

export const metadata = { title: "Хяналт · Duudlga" };
export const dynamic = "force-dynamic";

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold text-[#6ec1ff]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const data = await getDashboardData(user.id);
  const info = levelInfo(user.level);
  const maxCount = Math.max(1, ...data.weekly.map((w) => w.count));
  const goalPct = Math.min(100, Math.round((data.dailyCompleted / Math.max(1, data.dailyGoal)) * 100));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">Сайн уу, {user.name?.split(" ")[0] ?? "найз"}</p>
          <h1 className="text-3xl font-black">Өнөөдрийн хяналт</h1>
        </div>
        <span className="chip bg-white/5 text-slate-300">
          {info ? `${info.name} · ${info.title}` : "Түвшин сонгоогүй"}
        </span>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Сурсан үг" value={data.learnedWords} hint="70+ оноотой давтсан үг" />
        <Stat label="Давтсан өгүүлбэр" value={data.sentencePractices} hint="бүтэн өгүүлбэрийн оролдлого" />
        <Stat label="Дундаж оноо" value={data.averageScore} hint="бүх дасгалын дундаж" />
        <Stat label="Streak" value={`${data.streak} өдөр`} hint="зорилго биелүүлсэн дараалсан өдөр" />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Долоо хоногийн ахиц</h2>
            <span className="text-xs text-slate-500">оролдлогын тоо</span>
          </div>
          {data.totalPractices === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-white/10 p-8 text-center">
              <p className="text-sm text-slate-400">Одоогоор оролдлого байхгүй байна.</p>
              <Link href="/practice" className="btn btn-primary mt-4 !px-4 !py-2 text-sm">
                Эхний дасгалаа хийх
              </Link>
            </div>
          ) : (
            <div className="mt-6 flex h-40 items-end gap-2">
              {data.weekly.map((point) => (
                <div key={point.day} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-32 w-full items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-[#3d7dff] to-[#8b9dff] transition-all"
                      style={{ height: `${Math.max(4, (point.count / maxCount) * 100)}%` }}
                      title={`${point.count} оролдлого · дундаж ${point.avg}`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">{point.day.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold">Өдөр тутмын зорилго</h2>
          <p className="mt-1 text-sm text-slate-400">
            {data.dailyCompleted} / {data.dailyGoal} дасгал
          </p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7c8cff] to-[#6ec1ff]"
              style={{ width: `${goalPct}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">Өнөөдөр {data.todayPractices} оролдлого хийсэн байна.</p>

          <h3 className="mt-6 text-sm font-semibold">Хамгийн их алддаг үгс</h3>
          {data.weakest.length ? (
            <ul className="mt-2 space-y-2">
              {data.weakest.map((w) => (
                <li key={w.text} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
                  <span className="truncate pr-2">{w.text}</span>
                  <span className="font-semibold text-amber-300">{w.avg}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Дасгал хийсний дараа энд харагдана.</p>
          )}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold">Сүүлийн дасгалууд</h2>
        {data.recent.length ? (
          <ul className="mt-3 divide-y divide-white/5">
            {data.recent.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-2 text-sm">
                <span className="truncate pr-3">{item.text}</span>
                <span className={item.score >= 70 ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>
                  {item.score}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">
            Одоогоор бүртгэгдсэн дасгал байхгүй. Дасгал хийсний дараа энд харагдана.
          </div>
        )}
      </section>
    </div>
  );
}
