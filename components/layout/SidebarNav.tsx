"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "Хяналт", icon: "▦" },
  { href: "/lessons", label: "Хичээл", icon: "🎓" },
  { href: "/conversation", label: "AI ярилцагч", icon: "🎙" },
  { href: "/pronunciation", label: "Дуудлага шалгах", icon: "🎯" },
  { href: "/vocabulary", label: "Үгийн сан", icon: "📚" },
  { href: "/practice", label: "Дасгал", icon: "🗣" },
  { href: "/typing", label: "Бичих дасгал", icon: "✍️" },
  { href: "/onboarding?edit=1", label: "Хэл ба түвшин", icon: "⚙" },
];

export default function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-row gap-1 overflow-x-auto pb-1 md:flex-col md:pb-0" aria-label="Үндсэн цэс">
      {ITEMS.map((item) => {
        const base = item.href.split("?")[0];
        const active = pathname === base || pathname.startsWith(`${base}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm transition ${
              active
                ? "bg-[var(--accent)]/15 font-semibold text-[var(--ink)] ring-1 ring-[var(--accent)]/40"
                : "text-[var(--ink-muted)] hover:bg-white/5 hover:text-[var(--ink)]"
            }`}
          >
            <span aria-hidden className="text-base">
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
