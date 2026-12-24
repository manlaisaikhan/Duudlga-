import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, clerkConfigured } from "@/lib/auth";
import GoogleButton from "@/components/auth/GoogleButton";

export const metadata = { title: "Нэвтрэх · Duudlga" };

const FEATURES = [
  {
    icon: <MicIcon />,
    title: "Микрофоноор дадлага",
    text: "Үг, өгүүлбэрийг чанга уншаад шууд оноо авна.",
  },
  {
    icon: <SparkIcon />,
    title: "AI зөвлөмж",
    text: "Аль үг, аль авиаг тод хэлэхээ монголоор хэлж өгнө.",
  },
  {
    icon: <ChartIcon />,
    title: "Ахицын хяналт",
    text: "Оноо, XP, өдрийн зорилго нэг дор хадгалагдана.",
  },
];

const STEPS = [
  "Хэл, түвшнээ сонгоно (A1–C2).",
  "Микрофоноор эхний дасгалаа хий.",
  "AI-ийн зөвлөмжөөр дуудлагаа сайжруул.",
];

// Чимэглэлийн долгион. Тогтсон утгатай тул server/client зөрүү гарахгүй.
const WAVE = [
  0.3, 0.5, 0.75, 0.45, 1, 0.6, 0.85, 0.4, 0.7, 0.95, 0.5, 0.8, 0.35, 0.9, 0.65, 0.45, 1, 0.55, 0.75, 0.4,
  0.85, 0.6, 0.95, 0.5, 0.7, 0.35, 0.9, 0.6, 0.8, 0.45, 0.65, 0.3,
];

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7" strokeLinecap="round" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" strokeLinejoin="round" />
      <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" strokeLinejoin="round" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 20V4M4 20h16" strokeLinecap="round" />
      <path d="M8 16v-5M12 16V7M16 16v-8M20 16v-3" strokeLinecap="round" />
    </svg>
  );
}

function Brand() {
  return (
    <Link href="/login" className="flex items-center gap-3 rounded-xl" aria-label="Duudlga — нүүр хуудас">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#7c8cff] to-[#6ec1ff] text-lg font-black text-[#04101f] shadow-[0_10px_28px_-10px_rgba(110,193,255,0.95)]">
        D
      </span>
      <span className="leading-tight">
        <span className="block text-base font-extrabold tracking-tight text-ink">Duudlga</span>
        <span className="block text-[11px] font-medium tracking-wide text-ink-subtle">Дуудлага · Үг · Өгүүлбэр</span>
      </span>
    </Link>
  );
}

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect(session.user.level ? "/dashboard" : "/onboarding");

  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="home-grid" />
        <div className="home-orb home-orb-a" />
        <div className="home-orb home-orb-b" />
        <div className="home-orb home-orb-c" />
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-12 pt-6 sm:px-8 sm:pt-8">
        <header className="home-rise flex items-center justify-between gap-4">
          <Brand />
          <div className="hidden sm:block">
            <span className="chip border border-white/10 bg-white/5 text-ink-muted">
              🇬🇧 Англи · 🇰🇷 Солонгос
            </span>
          </div>
        </header>

        <div className="grid flex-1 content-center items-center gap-8 py-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-x-16 lg:gap-y-0 lg:py-14">
          <section
            aria-labelledby="hero-title"
            className="home-rise order-1 lg:col-start-1 lg:row-start-1"
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-ink-muted">
              <span aria-hidden className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6ec1ff] opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#6ec1ff]" />
              </span>
              AI дуудлагын үнэлгээ
            </p>

            <h1
              id="hero-title"
              className="mt-5 text-balance text-[2.35rem] font-black leading-[1.06] tracking-[-0.03em] text-ink sm:text-5xl lg:text-[3.6rem]"
            >
              Дуудлагаа шалгаж,
              <br />
              <span className="home-gradient-text">итгэлтэй ярь.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              Англи, солонгос хэлээ өдөрт 10 минутад дасгаллаарай. Микрофоноор уншиж, AI-ийн үнэлгээ, алдсан
              авиа, зөвлөмжийг монголоор шууд авна.
            </p>

            <div aria-hidden className="home-wave mt-8">
              {WAVE.map((h, i) => (
                <i
                  key={i}
                  style={{ "--h": `${Math.round(h * 100)}%`, "--d": `${(i % 9) * 0.09}s` } as CSSProperties}
                />
              ))}
            </div>
          </section>

          <section
            aria-labelledby="login-title"
            className="home-card card relative order-2 mx-auto w-full max-w-md p-6 sm:p-8 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:max-w-none lg:self-center"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9bd4ff]">Нэвтрэх</p>
            <h2
              id="login-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-[1.7rem]"
            >
              Тавтай морил
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Нэг товчоор нэвтэрээд дасгалаа үргэлжлүүлээрэй.
            </p>

            <div className="mt-6">
              <GoogleButton configured={clerkConfigured} />
            </div>

            <p className="mt-3 text-center text-xs text-ink-subtle">
              Шинэ хэрэглэгч бол бүртгэл автоматаар үүснэ.
            </p>

            {!clerkConfigured ? (
              <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-left text-xs leading-relaxed text-amber-200">
                Clerk нэвтрэлт тохируулаагүй байна. <code>.env.local</code> файлд{" "}
                <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> болон <code>CLERK_SECRET_KEY</code> утгыг оруулна уу.
              </p>
            ) : null}

            <div className="my-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
              <span className="h-px flex-1 bg-white/10" />
              Дараагийн алхам
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <ol className="space-y-3">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-ink-muted">
                  <span className="mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#6ec1ff]/10 text-[11px] font-bold text-[#9bd4ff] ring-1 ring-inset ring-[#6ec1ff]/25">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-ink-subtle">
              Үргэлжлүүлснээр таны нэр, и-мэйл, профайл зургийг бүртгэл үүсгэхэд ашиглана. Бид нууц үг хадгалахгүй.{" "}
              <Link
                href="/"
                className="font-medium text-[#9bd4ff] underline decoration-[#9bd4ff]/40 underline-offset-2 transition hover:decoration-[#9bd4ff]"
              >
                Дэлгэрэнгүй
              </Link>
            </p>
          </section>

          <section
            aria-label="Боломжууд"
            className="home-rise order-3 lg:col-start-1 lg:row-start-2 lg:mt-6"
            style={{ animationDelay: "0.12s" }}
          >
            <ul className="grid gap-3">
              {FEATURES.map((feature) => (
                <li key={feature.title} className="home-feature soft flex items-start gap-3.5 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#6ec1ff]/10 text-[#9bd4ff] ring-1 ring-inset ring-[#6ec1ff]/20">
                    {feature.icon}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">{feature.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-ink-muted">{feature.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
