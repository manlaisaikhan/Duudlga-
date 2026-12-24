import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { levelInfo, type CefrLevel } from "@/lib/levels";
import { languageInfo, type Language } from "@/lib/languages";
import SidebarNav from "./SidebarNav";

type Props = {
  user: { name?: string | null; email?: string | null; image?: string | null; level: CefrLevel | null; language?: Language; xp: number };
};

export default function Sidebar({ user }: Props) {
  const info = levelInfo(user.level);
  const lang = languageInfo(user.language);

  return (
    <aside className="flex w-full shrink-0 flex-col gap-6 border-b border-white/10 bg-[#080f1d]/80 p-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <Link href="/dashboard" className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#7c8cff] to-[#6ec1ff] text-lg font-black text-[#04101f]">
          D
        </span>
        <span className="text-lg font-bold tracking-tight">Duudlga</span>
      </Link>

      <SidebarNav />

      <div className="mt-auto space-y-3">
        <div className="soft p-3">
          <div className="flex items-center gap-2">
            {user.image ? (
              <img src={user.image} alt="" className="h-8 w-8 rounded-full" />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-sm font-semibold">
                {(user.name ?? user.email ?? "U").slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name ?? "Хэрэглэгч"}</p>
              <p className="truncate text-xs text-slate-400">{user.email ?? ""}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="chip bg-white/5 text-slate-300">
              {lang.flag} {lang.name} · {info ? info.name : "—"}
            </span>
            <span className="font-semibold text-emerald-300">{user.xp} XP</span>
          </div>
        </div>

        <SignOutButton signOutOptions={{ redirectUrl: "/" }}>
          <button type="button" className="btn btn-ghost w-full !py-2 text-sm">
            Гарах
          </button>
        </SignOutButton>
      </div>
    </aside>
  );
}
