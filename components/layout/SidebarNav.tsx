"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "Хяналт", icon: "▦" },
  { href: "/typing", label: "Бичих дасгал", icon: "✍️" },
  { href: "/practice", label: "Дасгал", icon: "🎙" },
  { href: "/vocabulary", label: "Үгийн сан", icon: "📚" },
  { href: "/conversation", label: "AI ярилцлага", icon: "💬" },
  { href: "/onboarding?edit=1", label: "Хэл ба түвшин", icon: "⚙" },
];

export default function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-row gap-1 overflow-x-auto md:flex-col">
      {ITEMS.map((item) => {
        const base = item.href.split("?")[0];
        const active = pathname.startsWith(base);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm transition ${
              active ? "bg-white/10 font-semibold text-white" : "text-slate-300 hover:bg-white/5"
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
