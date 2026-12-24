import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { getLessonsForUser } from "@/lib/lessons";
import { LESSON_TYPE_INFO } from "@/lib/lesson-types";
import { levelInfo } from "@/lib/levels";

export const metadata = { title: "Хичээлүүд · Duudlga" };
export const dynamic = "force-dynamic";

export default async function LessonsPage() {
  const user = await requireOnboardedUser();
  const groups = await getLessonsForUser(user.id, user.language);

  const recommended =
    groups.flatMap((g) => g.lessons).find((l) => l.level === user.level && !l.completed && !l.locked) ??
    groups.flatMap((g) => g.lessons).find((l) => !l.completed && !l.locked) ??
    null;

  const totalLessons = groups.reduce((sum, g) => sum + g.total, 0);
  const doneLessons = groups.reduce((sum, g) => sum + g.completedCount, 0);
  const overallPct = totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">🎓 Learning Path</span>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Хичээлүүд</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ink-muted)]">
            Түвшин тус бүрээр үгийн сан, сонсгол, дуудлага, дүрэм, яриа, өдөр тутмын ярианы хичээлүүд. Хичээл дуусгахад XP
            авч, дараагийн хичээл нээгдэнэ.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-[var(--ink-subtle)]">Нийт ахиц</p>
            <p className="text-lg font-bold">
              {doneLessons} / {totalLessons} хичээл
            </p>
          </div>
          <div className="grid h-14 w-14 place-items-center rounded-full border-4 border-[var(--line)] text-sm font-bold">
            {overallPct}%
          </div>
        </div>
      </header>

      {user.language !== "ENGLISH" ? (
        <div className="card space-y-2 p-6 text-center">
          <p className="text-lg font-semibold">Хичээлийн систем одоогоор англи хэлэнд зориулагдсан</p>
          <p className="text-sm text-[var(--ink-muted)]">
            Таны сонгосон хэлэнд зориулсан үг, өгүүлбэр, дуудлагын дасгал, AI ярилцлага бүрэн ажиллаж байна. Хичээл үзэхийн
            тулд хэлээ англи болгож солино уу.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/practice" className="btn btn-primary !px-4 !py-2 text-sm">
              Дасгал руу
            </Link>
            <Link href="/onboarding?edit=1" className="btn btn-ghost !px-4 !py-2 text-sm">
              Хэл солих
            </Link>
          </div>
        </div>
      ) : recommended ? (
        <div className="card relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[var(--accent)]/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">Дараагийн хичээл</p>
              <h2 className="mt-1 text-xl font-black sm:text-2xl">{recommended.title}</h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">{recommended.description}</p>
            </div>
            <Link href={`/lessons/${recommended.slug}`} className="btn btn-primary !px-5 !py-2.5 text-sm">
              Эхлэх →
            </Link>
          </div>
        </div>
      ) : null}

      {groups.map((group) => {
        const info = levelInfo(group.level);
        const isCurrent = user.level === group.level;
        return (
          <section key={group.level} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black">
                  {group.level} · {info?.title ?? ""}
                </h2>
                {isCurrent ? <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">Таны түвшин</span> : null}
              </div>
              <span className="text-xs text-[var(--ink-subtle)]">
                {group.completedCount} / {group.total} дууссан
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.lessons.map((lesson) => {
                const typeInfo = LESSON_TYPE_INFO[lesson.type] ?? { label: lesson.type, icon: "📘" };
                if (lesson.locked) {
                  return (
                    <div
                      key={lesson.id}
                      className="card flex flex-col gap-2 p-4 opacity-55"
                      title="Өмнөх хичээлээ дуусгасны дараа нээгдэнэ"
                    >
                      <div className="flex items-center justify-between">
                        <span className="chip bg-white/5 text-[var(--ink-muted)]">
                          {typeInfo.icon} {typeInfo.label}
                        </span>
                        <span aria-hidden>🔒</span>
                      </div>
                      <p className="font-bold">{lesson.title}</p>
                      <p className="text-xs text-[var(--ink-subtle)]">{lesson.description}</p>
                      <p className="mt-auto text-xs text-[var(--ink-subtle)]">+{lesson.xp} XP · Өмнөх хичээлээ дуусгана уу</p>
                    </div>
                  );
                }
                return (
                  <Link
                    key={lesson.id}
                    href={`/lessons/${lesson.slug}`}
                    className={`card flex flex-col gap-2 p-4 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50 ${
                      lesson.completed ? "border-emerald-400/30" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="chip bg-white/5 text-[var(--ink-muted)]">
                        {typeInfo.icon} {typeInfo.label}
                      </span>
                      {lesson.completed ? (
                        <span className="chip bg-emerald-500/15 text-emerald-300">✓ {lesson.bestScore}</span>
                      ) : (
                        <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">Шинэ</span>
                      )}
                    </div>
                    <p className="font-bold">{lesson.title}</p>
                    <p className="text-xs text-[var(--ink-muted)]">{lesson.description}</p>
                    <p className="mt-auto flex items-center justify-between text-xs text-[var(--ink-subtle)]">
                      <span>+{lesson.xp} XP</span>
                      <span className="font-semibold text-[var(--accent)]">{lesson.completed ? "Дахин үзэх →" : "Эхлэх →"}</span>
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
