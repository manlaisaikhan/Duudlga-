import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { levelInfo, type CefrLevel } from "@/lib/levels";
import { languageInfo, type Language } from "@/lib/languages";
import SidebarNav from "./SidebarNav";
import ThemeToggle from "./ThemeToggle";

type Props = {
  user: { name?: string | null; email?: string | null; image?: string | null; level: CefrLevel | null; language?: Language; xp: number };
};

export default function Sidebar({ user }: Props) {
  const info = levelInfo(user.level);
  const lang = languageInfo(user.language);

  return (
    <aside className="app-sidebar flex w-full shrink-0 flex-col gap-5 border-b p-5 md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="flex items-center justify-between gap-2">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#7c8cff] to-[#6ec1ff] text-lg font-black text-[#04101f]">
            D
          </span>
          <span className="text-lg font-bold tracking-tight">Duudlga</span>
        </Link>
        <ThemeToggle />
      </div>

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
              <p className="truncate text-xs text-[var(--ink-subtle)]">{user.email ?? ""}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="chip bg-white/5 text-[var(--ink-muted)]">
              {lang.flag} {lang.name} · {info ? info.name : "—"}
            </span>
            <span className="font-semibold text-emerald-400">{user.xp} XP</span>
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
