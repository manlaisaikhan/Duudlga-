"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "light") document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem("duudlga.theme", next);
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Цайвар горим руу шилжих" : "Харанхуй горим руу шилжих"}
      title={theme === "dark" ? "Цайвар горим" : "Харанхуй горим"}
      className="grid h-9 w-9 place-items-center rounded-xl border border-[var(--line)] bg-white/5 text-base transition hover:border-[var(--accent)]/60"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
