import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { CEFR_LEVELS } from "@/lib/levels";
import { LANGUAGES, languageInfo, type Language } from "@/lib/languages";
import { saveLevel } from "./actions";

export const metadata = { title: "Хэл ба түвшин · Duudlga" };

type Props = { searchParams: Promise<{ edit?: string; error?: string }> };

export default async function OnboardingPage({ searchParams }: Props) {
  const params = await searchParams;
  const user = await requireUser();
  const editing = params.edit === "1";
  const language: Language = user.language ?? "ENGLISH";

  if (user.level && !editing) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <div className="text-center">
        <span className="chip bg-[#6ec1ff]/15 text-[#9bd4ff]">Хэл ба түвшин</span>
        <h1 className="mt-4 text-3xl font-black sm:text-4xl">Хэл, түвшнээ сонгоно уу</h1>
        <p className="mt-2 text-slate-400">
          Сонгосон хэл, түвшинд тохируулан үг, өгүүлбэр, бичих дасгал, дуудлагын дасгал, AI ярилцлагыг бэлтгэнэ.
          Дараа нь хэзээ ч сольж болно.
        </p>
      </div>

      <form action={saveLevel} className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Хэл</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {LANGUAGES.map((lang) => (
            <label
              key={lang.id}
              className="card group cursor-pointer p-5 transition hover:-translate-y-0.5 hover:border-[#6ec1ff]/50 has-checked:border-[#6ec1ff]/70 has-checked:ring-1 has-checked:ring-[#6ec1ff]/40"
            >
              <input
                type="radio"
                name="language"
                value={lang.id}
                defaultChecked={language === lang.id}
                className="peer sr-only"
                required
              />
              <div className="flex items-center justify-between">
                <span className="text-xl font-black">
                  {lang.flag} {lang.name}
                </span>
                <span className="chip bg-white/5 text-slate-300">{lang.native}</span>
              </div>
              <p className="mt-2 text-sm text-slate-400">{lang.desc}</p>
              <p className="mt-3 hidden text-xs font-semibold text-[#6ec1ff] peer-checked:block">✓ Сонгогдсон</p>
            </label>
          ))}
        </div>

        <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Түвшин ({languageInfo(language).name} хэл)
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CEFR_LEVELS.map((level) => (
            <label
              key={level.id}
              className="card group cursor-pointer p-5 transition hover:-translate-y-0.5 hover:border-[#6ec1ff]/50 has-checked:border-[#6ec1ff]/70 has-checked:ring-1 has-checked:ring-[#6ec1ff]/40"
            >
              <input
                type="radio"
                name="level"
                value={level.id}
                defaultChecked={user.level === level.id}
                className="peer sr-only"
                required
              />
              <div className="flex items-center justify-between">
                <span className={`bg-gradient-to-r ${level.gradient} bg-clip-text text-2xl font-black text-transparent`}>
                  {level.name}
                </span>
                <span className="chip bg-white/5 text-slate-300">{level.title}</span>
              </div>
              <p className="mt-2 text-sm text-slate-400">{level.desc}</p>
              <p className="mt-3 hidden text-xs font-semibold text-[#6ec1ff] peer-checked:block">✓ Сонгогдсон</p>
            </label>
          ))}
        </div>

        {params.error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
            Хэл эсвэл түвшин сонгоогүй байна. Нэгийг сонгоно уу.
          </p>
        ) : null}

        <div className="mt-6 flex justify-center gap-3">
          <button type="submit" className="btn btn-primary">
            Хадгалаад үргэлжлүүлэх →
          </button>
        </div>
      </form>
    </main>
  );
}
