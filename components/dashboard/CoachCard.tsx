"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

type Plan = { summaryMn: string; tips: string[]; practiceFocus: string[] };

export default function CoachCard({ configured }: { configured: boolean }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/coach", { method: "POST" });
      const data = (await response.json()) as { plan?: Plan; error?: string };
      if (!response.ok || !data.plan) throw new Error(data.error ?? "AI зөвлөгөө гаргаж чадсангүй.");
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (configured) void load();
  }, [configured, load]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 }}
      className="card relative overflow-hidden p-5 sm:p-6"
    >
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#7c8cff]/20 blur-3xl" />
      <div className="relative space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#7c8cff] to-[#6ec1ff] text-lg">🤖</span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">AI Learning Assistant</p>
              <h2 className="text-lg font-black">Танд зориулсан сургалтын төлөвлөгөө</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading || !configured}
            className="btn btn-ghost !px-3 !py-1.5 text-xs"
          >
            {loading ? "Бодож байна…" : "↻ Дахин авах"}
          </button>
        </div>

        {!configured ? (
          <p className="text-sm text-amber-300">
            AI зөвлөгөө авахын тулд GEMINI_API_KEY тохируулна уу. Бусад бүх статистик бодит мэдээллээр харагдаж байна.
          </p>
        ) : loading && !plan ? (
          <div className="space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
            <div className="h-4 w-full animate-pulse rounded bg-white/10" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-white/10" />
          </div>
        ) : error ? (
          <div className="space-y-2">
            <p className="text-sm text-[var(--ink-muted)]">{error}</p>
            <button type="button" onClick={() => void load()} className="btn btn-ghost !px-3 !py-1.5 text-xs">
              Дахин оролдох
            </button>
          </div>
        ) : plan ? (
          <>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">{plan.summaryMn}</p>
            {plan.tips.length ? (
              <ul className="grid gap-2 sm:grid-cols-3">
                {plan.tips.map((tip, i) => (
                  <li key={i} className="soft p-3 text-sm">
                    <span className="mr-1 font-bold text-[var(--accent)]">{i + 1}.</span>
                    {tip}
                  </li>
                ))}
              </ul>
            ) : null}
            {plan.practiceFocus.length ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[var(--ink-subtle)]">Эхлээд давтах:</span>
                {plan.practiceFocus.map((item) => (
                  <Link
                    key={item}
                    href={/^\S+$/.test(item) ? `/pronunciation?mode=word&text=${encodeURIComponent(item)}` : "/practice"}
                    className="chip border border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--ink)] transition hover:bg-[var(--accent)]/20"
                  >
                    🎯 {item}
                  </Link>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-[var(--ink-muted)]">Зөвлөгөө ачаалж байна…</p>
        )}
      </div>
    </motion.section>
  );
}
