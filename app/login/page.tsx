import { redirect } from "next/navigation";
import { auth, googleConfigured } from "@/lib/auth";
import GoogleButton from "@/components/auth/GoogleButton";

export const metadata = { title: "Нэвтрэх · Duudlga" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect(session.user.level ? "/dashboard" : "/onboarding");

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="card w-full max-w-md p-8 text-center float-in">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#7c8cff] to-[#6ec1ff] text-2xl font-black text-[#04101f]">
          D
        </span>
        <h1 className="mt-5 text-2xl font-bold">Duudlga-д тавтай морил</h1>
        <p className="mt-2 text-sm text-slate-400">
          Google бүртгэлээрээ нэвтэрч, дуудлага, үгийн сан, ахицаа нэг дор хөтөл.
        </p>

        <div className="mt-7">
          <GoogleButton configured={googleConfigured} />
        </div>

        {!googleConfigured ? (
          <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-left text-xs text-amber-200">
            Google нэвтрэлт тохируулаагүй байна. <code>.env.local</code> файлд{" "}
            <code>AUTH_GOOGLE_ID</code> болон <code>AUTH_GOOGLE_SECRET</code> утгыг оруулна уу.
          </p>
        ) : null}

        <p className="mt-6 text-xs text-slate-500">
          Үргэлжлүүлснээр таны нэр, и-мэйл, профайл зургийг бүртгэл үүсгэхэд ашиглана.
        </p>
      </div>
    </main>
  );
}
