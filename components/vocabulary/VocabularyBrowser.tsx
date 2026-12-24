"use client";

import { useMemo, useState, useTransition } from "react";
import { speak } from "@/lib/useSpeech";
import type { VocabularyItem } from "@/lib/vocabulary";
import { CEFR_LEVELS } from "@/lib/levels";
import { toggleFavorite, toggleLearned } from "@/app/(app)/vocabulary/actions";

const CATEGORY_LABELS: Record<string, string> = {
  DAILY: "Daily",
  ACADEMIC: "Academic",
  BUSINESS: "Business",
  IELTS: "IELTS",
  TRAVEL: "Travel",
  TECHNOLOGY: "Technology",
  EDUCATION: "Education",
  CONVERSATION: "Conversation",
};

type Filter = "all" | "favorite" | "learned" | "review";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Бүгд" },
  { id: "favorite", label: "Дуртай" },
  { id: "learned", label: "Сурсан" },
  { id: "review", label: "Давтах" },
];

function WordCard({ item }: { item: VocabularyItem }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (action: (id: string) => Promise<void>) => {
    setError(null);
    startTransition(async () => {
      try {
        await action(item.id);
      } catch {
        setError("Хадгалж чадсангүй. Дахин оролдоно уу.");
      }
    });
  };

  return (
    <article className={`card p-5 ${pending ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-2xl font-bold">{item.word}</h3>
          {item.ipa ? <p className="mt-1 font-mono text-sm text-[#6ec1ff]">/{item.ipa}/</p> : null}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="chip bg-white/5 text-slate-300">{item.level}</span>
          <button
            type="button"
            onClick={() => run(toggleFavorite)}
            disabled={pending}
            aria-label={item.favorite ? "Дуртайгаас хасах" : "Дуртайгаар хадгалах"}
            className={`text-xl leading-none transition ${item.favorite ? "text-amber-300" : "text-slate-500 hover:text-slate-300"}`}
          >
            {item.favorite ? "★" : "☆"}
          </button>
        </div>
      </div>

      <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-[#c9d9ff]">
        {item.mnPronunciation ?? "—"}
      </p>
      <p className="mt-2 text-slate-200">{item.translation}</p>
      <p className="mt-1 text-sm text-slate-400">{item.definition}</p>

      <p className="mt-3 text-sm italic text-slate-400">“{item.example}”</p>
      <p className="text-xs text-slate-500">{item.exampleTranslation}</p>

      {item.syllableBreakdown ? (
        <p className="mt-3 text-xs text-slate-500">
          Үеэр: <span className="text-slate-300">{item.syllableBreakdown}</span>
        </p>
      ) : null}
      {item.stressNote ? <p className="mt-1 text-xs text-slate-500">💡 {item.stressNote}</p> : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button className="btn btn-ghost !px-3 !py-2 text-sm" onClick={() => speak(item.word)}>
          🔊 Сонсох
        </button>
        <button
          className={`btn !px-3 !py-2 text-sm ${item.learned ? "btn-ghost text-emerald-300" : "btn-primary"}`}
          onClick={() => run(toggleLearned)}
          disabled={pending}
        >
          {item.learned ? "✓ Сурсан" : "Сурсан гэж тэмдэглэх"}
        </button>
        <span className="ml-auto text-xs text-slate-500">
          {item.bestScore ? `Хамгийн сайн: ${item.bestScore}` : "Оноо байхгүй"}
        </span>
      </div>

      {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
    </article>
  );
}

export default function VocabularyBrowser({ items }: { items: VocabularyItem[] }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [random, setRandom] = useState<VocabularyItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (level !== "all" && item.level !== level) return false;
      if (category !== "all" && item.category !== category) return false;
      if (filter === "favorite" && !item.favorite) return false;
      if (filter === "learned" && !item.learned) return false;
      if (filter === "review" && item.learned) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q)
      );
    });
  }, [items, query, level, category, filter]);

  const pickRandom = () => {
    const pool = filtered.length ? filtered : items;
    if (!pool.length) return;
    setRandom(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Үг хайх: үг эсвэл монгол"
          className="min-w-[220px] flex-1 rounded-xl border border-white/10 bg-[#081426] px-4 py-2.5 text-sm outline-none focus:border-[#6ec1ff]/60"
        />
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#081426] px-3 py-2.5 text-sm"
        >
          <option value="all">Бүх түвшин</option>
          {CEFR_LEVELS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} · {l.title}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#081426] px-3 py-2.5 text-sm"
        >
          <option value="all">Бүх ангилал</option>
          {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <button type="button" onClick={pickRandom} className="btn btn-primary !px-4 !py-2.5 text-sm">
          🎲 Санамсаргүй үг
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`chip border px-3 py-1.5 ${
              filter === f.id
                ? "border-[#6ec1ff]/60 bg-[#6ec1ff]/15 text-white"
                : "border-white/10 bg-white/5 text-slate-300"
            }`}
          >
            {f.label}
          </button>
        ))}
        <span className="chip bg-white/5 text-slate-400">{filtered.length} үг</span>
      </div>

      {random ? (
        <div className="card border-[#6ec1ff]/40 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-widest text-slate-400">Санамсаргүй үг</p>
            <button onClick={() => setRandom(null)} className="text-sm text-slate-400 hover:text-white">
              Хаах ✕
            </button>
          </div>
          <p className="mt-1 text-2xl font-bold">{random.word}</p>
          {random.ipa ? <p className="font-mono text-sm text-[#6ec1ff]">/{random.ipa}/</p> : null}
          <p className="text-sm text-[#c9d9ff]">{random.mnPronunciation}</p>
          <p className="text-sm text-slate-300">{random.translation}</p>
          <button className="btn btn-ghost mt-2 !px-3 !py-2 text-sm" onClick={() => speak(random.word)}>
            🔊 Сонсох
          </button>
        </div>
      ) : null}

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <WordCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="card p-8 text-center text-sm text-slate-400">
          Энэ шүүлтүүрт үг олдсонгүй. Хайлт эсвэл шүүлтүүрээ өөрчилнө үү.
        </div>
      )}
    </div>
  );
}
