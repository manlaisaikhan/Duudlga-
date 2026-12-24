import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { clerkConfigured } from "@/lib/auth";
import GoogleButton from "@/components/auth/GoogleButton";

export const metadata = { title: "Нэвтрэх · Duudlga" };

const FEATURES = [
  {
    icon: "🎙",
    title: "Микрофоноор дадлага",
    text: "Үг, өгүүлбэрийг чанга уншаад шууд оноо авна.",
  },
  {
    icon: "🧠",
    title: "AI зөвлөмж",
    text: "Аль үг, аль авиаг тод хэлэхээ монголоор хэлж өгнө.",
  },
  {
    icon: "📈",
    title: "Ахицын хяналт",
    text: "Оноо, XP, өдрийн зорилго бүгд нэг дор хадгалагдана.",
  },
];

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect(session.user.level ? "/dashboard" : "/onboarding");

  return (
    <main className="relative flex min-h-screen items-center overflow-hidden px-4 py-10 sm:px-6 sm:py-14">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-16 h-80 w-80 rounded-full bg-[#3d7dff]/25 blur-3xl" />
        <div className="absolute -right-20 top-1/4 h-96 w-96 rounded-full bg-[#6ec1ff]/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[#00dcc8]/10 blur-3xl" />
      </div>

      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <section className="hidden lg:block">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#7c8cff] to-[#6ec1ff] text-xl font-black text-[#04101f] shadow-lg shadow-[#3d7dff]/30">
              D
            </span>
            <div>
              <p className="text-lg font-black tracking-tight">Duudlga</p>
              <p className="text-xs text-slate-400">Англи дуудлагын платформ</p>
            </div>
          </div>

          <h1 className="mt-8 text-4xl font-black leading-[1.1] tracking-tight">
            Англиар{" "}
            <span className="bg-gradient-to-r from-[#9bd4ff] to-[#7c8cff] bg-clip-text text-transparent">
              итгэлтэй
            </span>
            <br />
            ярьж сур.
          </h1>
          <p className="mt-4 max-w-md text-slate-400">
            Өдөрт 10 минут зарцуул. Микрофоноор хэл, AI-ийн үнэлгээ ав, алдаагаа засаж яв.
          </p>

          <ul className="mt-8 space-y-3">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="soft flex items-start gap-3 p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/5 text-base">
                  {feature.icon}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-100">{feature.title}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{feature.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card float-in mx-auto w-full max-w-md p-7 sm:p-8">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#7c8cff] to-[#6ec1ff] text-lg font-black text-[#04101f]">
              D
            </span>
            <div>
              <p className="font-black leading-tight">Duudlga</p>
              <p className="text-[11px] text-slate-400">Англи дуудлагын платформ</p>
            </div>
          </div>

          <h2 className="mt-6 text-2xl font-bold tracking-tight lg:mt-0">Тавтай морил</h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Нэг товчоор нэвтэрээд дасгалаа үргэлжлүүлээрэй.
          </p>

          <div className="mt-6">
            <GoogleButton configured={clerkConfigured} />
          </div>

          <p className="mt-3 text-center text-xs text-slate-500">
            Шинэ хэрэглэгч бол бүртгэл автоматаар үүснэ.
          </p>

          {!clerkConfigured ? (
            <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-left text-xs text-amber-200">
              Clerk нэвтрэлт тохируулаагүй байна. <code>.env.local</code> файлд{" "}
              <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> болон <code>CLERK_SECRET_KEY</code> утгыг оруулна уу.
            </p>
          ) : null}

          <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-widest text-slate-600">
            <span className="h-px flex-1 bg-white/10" />
            дараагийн алхам
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <ol className="space-y-2 text-sm text-slate-400">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#6ec1ff]/15 text-[11px] font-bold text-[#9bd4ff]">
                1
              </span>
              Түвшнээ сонгоно (A1–C2).
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#6ec1ff]/15 text-[11px] font-bold text-[#9bd4ff]">
                2
              </span>
              Микрофоноор эхний дасгалаа хий.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#6ec1ff]/15 text-[11px] font-bold text-[#9bd4ff]">
                3
              </span>
              AI-ийн зөвлөмжөөр дуудлагаа сайжруул.
            </li>
          </ol>

          <p className="mt-6 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-slate-500">
            Үргэлжлүүлснээр таны нэр, и-мэйл, профайл зургийг бүртгэл үүсгэхэд ашиглана. Бид нууц үг хадгалахгүй.{" "}
            <Link href="/" className="text-[#9bd4ff] underline-offset-2 hover:underline">
              Дэлгэрэнгүй
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
