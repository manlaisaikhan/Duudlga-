"use client";

import { useState } from "react";

export default function GoogleButton({ configured }: { configured: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const { signIn } = await import("next-auth/react");
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch {
      setError("Нэвтрэлт эхлүүлж чадсангүй. Дахин оролдоно уу.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={!configured || loading}
        aria-busy={loading}
        className="group relative flex w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white px-5 py-3.5 text-[15px] font-semibold text-[#111827] shadow-lg shadow-black/20 transition hover:bg-slate-50 hover:shadow-xl hover:shadow-black/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6ec1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1b30] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-white"
      >
        {loading ? (
          <span
            aria-hidden
            className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-[#4285F4]"
          />
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.8c2.2-2 3.6-5 3.6-8.9Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-3c-1.1.7-2.4 1.1-4.1 1.1-3.1 0-5.8-2.1-6.7-5H1.4v3.1A12 12 0 0 0 12 24Z"
            />
            <path fill="#FBBC05" d="M5.3 14.2a7.2 7.2 0 0 1 0-4.5V6.6H1.4a12 12 0 0 0 0 10.7l3.9-3.1Z" />
            <path
              fill="#EA4335"
              d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.4 6.6l3.9 3.1c.9-2.9 3.6-5 6.7-5Z"
            />
          </svg>
        )}
        <span>{loading ? "Google руу шилжиж байна…" : "Google-ээр нэвтрэх"}</span>
      </button>

      {!configured ? (
        <p className="mt-2 text-center text-xs text-slate-500">Одоогоор нэвтрэлт хаалттай байна.</p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        Аюулгүй, нууц үг шаардахгүй
      </p>
    </div>
  );
}
