"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { speak } from "@/lib/useSpeech";
import type { PersonalWordItem } from "@/lib/personal-words";
import {
  addPersonalWord,
  deletePersonalWord,
  togglePersonalFavorite,
  togglePersonalLearned,
  updatePersonalWord,
} from "@/app/(app)/vocabulary/actions";

type Filter = "all" | "favorite" | "learned" | "review";

function AddWordForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [translation, setTranslation] = useState("");
  const [definition, setDefinition] = useState("");
  const [example, setExample] = useState("");
  const [exampleTranslation, setExampleTranslation] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [translating, setTranslating] = useState(false);
  const [pending, startTransition] = useTransition();

  const autoTranslate = async () => {
    if (!word.trim()) {
      setMessage({ ok: false, text: "Эхлээд англи үгээ бичнэ үү." });
      return;
    }
    setTranslating(true);
    setMessage(null);
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: word.trim() }),
      });
      const data = (await response.json()) as { translation?: string; error?: string };
      if (!response.ok || !data.translation) throw new Error(data.error ?? "Орчуулж чадсангүй.");
      setTranslation(data.translation);
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Орчуулга авахад алдаа гарлаа." });
    } finally {
      setTranslating(false);
    }
  };

  const submit = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await addPersonalWord({
        word,
        translation,
        definition,
        example,
        exampleTranslation,
        source: "manual",
      });
      setMessage({ ok: result.ok, text: result.message ?? (result.ok ? "Нэмэгдлээ." : "Алдаа гарлаа.") });
      if (result.ok) {
        setWord("");
        setTranslation("");
        setDefinition("");
        setExample("");
        setExampleTranslation("");
        router.refresh();
      }
    });
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary !px-4 !py-2.5 text-sm">
        + Шинэ үг нэмэх
      </button>
    );
  }

  return (
    <div className="soft w-full space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Шинэ үг нэмэх</h3>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)]">
          Хаах ✕
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-subtle)]">Англи үг / хэллэг *</label>
          <input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="Жишээ: entrepreneur"
            className="input-field w-full"
            autoComplete="off"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-subtle)]">Монгол орчуулга *</label>
          <div className="flex gap-2">
            <input
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              placeholder="Жишээ: бизнес эрхлэгч"
              className="input-field w-full"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={autoTranslate}
              disabled={translating || !word.trim()}
              className="btn btn-ghost shrink-0 !px-3 !py-2 text-xs"
              title="Gemini AI-аар орчуулах"
            >
              {translating ? "…" : "AI орчуулга"}
            </button>
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-[var(--ink-subtle)]">Англи тайлбар (сонголтоор)</label>
          <input
            value={definition}
            onChange={(e) => setDefinition(e.target.value)}
            placeholder="A person who starts a business."
            className="input-field w-full"
            autoComplete="off"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-subtle)]">Жишээ өгүүлбэр (сонголтоор)</label>
          <input
            value={example}
            onChange={(e) => setExample(e.target.value)}
            placeholder="She is a young entrepreneur."
            className="input-field w-full"
            autoComplete="off"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-subtle)]">Жишээний орчуулга (сонголтоор)</label>
          <input
            value={exampleTranslation}
            onChange={(e) => setExampleTranslation(e.target.value)}
            placeholder="Тэр бол залуу бизнес эрхлэгч."
            className="input-field w-full"
            autoComplete="off"
          />
        </div>
      </div>
      {message ? (
        <p className={`text-sm ${message.ok ? "text-emerald-300" : "text-rose-300"}`}>{message.text}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={submit} disabled={pending} className="btn btn-primary !px-4 !py-2 text-sm">
          {pending ? "Хадгалж байна…" : "Үгсэнд нэмэх"}
        </button>
        <button
          type="button"
          onClick={autoTranslate}
          disabled={translating || !word.trim()}
          className="btn btn-ghost !px-4 !py-2 text-sm sm:hidden"
        >
          AI орчуулга авах
        </button>
      </div>
    </div>
  );
}

function PersonalWordCard({ item }: { item: PersonalWordItem }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [translation, setTranslation] = useState(item.translation);
  const [definition, setDefinition] = useState(item.definition ?? "");
  const [example, setExample] = useState(item.example ?? "");
  const [exampleTranslation, setExampleTranslation] = useState(item.exampleTranslation ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await fn();
        if (!result.ok) setError(result.message ?? "Алдаа гарлаа.");
        router.refresh();
      } catch {
        setError("Хадгалж чадсангүй. Дахин оролдоно уу.");
      }
    });
  };

  const saveEdit = () => {
    run(async () => {
      const result = await updatePersonalWord({ id: item.id, translation, definition, example, exampleTranslation });
      if (result.ok) setEditing(false);
      return result;
    });
  };

  return (
    <article className={`card p-5 ${pending ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-bold">{item.word}</h3>
            {item.source === "chat" ? (
              <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">💬 AI ярианаас</span>
            ) : null}
            {item.needsReview ? <span className="chip bg-amber-500/15 text-amber-200">Давтах</span> : null}
          </div>
          {item.ipa ? <p className="mt-1 font-mono text-sm text-[var(--accent)]">/{item.ipa}/</p> : null}
        </div>
        <button
          type="button"
          onClick={() => run(() => togglePersonalFavorite(item.id))}
          disabled={pending}
          aria-label={item.favorite ? "Дуртайгаас хасах" : "Дуртайгаар хадгалах"}
          className={`text-xl leading-none transition ${item.favorite ? "text-amber-300" : "text-[var(--ink-subtle)] hover:text-amber-200"}`}
        >
          {item.favorite ? "★" : "☆"}
        </button>
      </div>

      {editing ? (
        <div className="mt-3 space-y-2">
          <input value={translation} onChange={(e) => setTranslation(e.target.value)} className="input-field w-full" placeholder="Монгол орчуулга" />
          <input value={definition} onChange={(e) => setDefinition(e.target.value)} className="input-field w-full" placeholder="Англи тайлбар" />
          <input value={example} onChange={(e) => setExample(e.target.value)} className="input-field w-full" placeholder="Жишээ өгүүлбэр" />
          <input
            value={exampleTranslation}
            onChange={(e) => setExampleTranslation(e.target.value)}
            className="input-field w-full"
            placeholder="Жишээний орчуулга"
          />
          <div className="flex gap-2">
            <button type="button" onClick={saveEdit} disabled={pending} className="btn btn-primary !px-3 !py-2 text-sm">
              Хадгалах
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost !px-3 !py-2 text-sm">
              Болих
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-[var(--ink)]">{item.translation}</p>
          {item.definition ? <p className="mt-2 text-sm text-[var(--ink-muted)]">{item.definition}</p> : null}
          {item.example ? (
            <>
              <p className="mt-3 text-sm italic text-[var(--ink-muted)]">“{item.example}”</p>
              {item.exampleTranslation ? <p className="text-xs text-[var(--ink-subtle)]">{item.exampleTranslation}</p> : null}
            </>
          ) : null}
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => speak(item.word)} className="btn btn-ghost !px-3 !py-2 text-sm">
          🔊 Сонсох
        </button>
        <Link
          href={`/pronunciation?mode=word&text=${encodeURIComponent(item.word)}`}
          className="btn btn-ghost !px-3 !py-2 text-sm"
        >
          🎯 Дуудлага шалгах
        </Link>
        <button
          type="button"
          onClick={() => run(() => togglePersonalLearned(item.id))}
          disabled={pending}
          className={`btn !px-3 !py-2 text-sm ${item.learned ? "btn-ghost text-emerald-300" : "btn-primary"}`}
        >
          {item.learned ? "✓ Сурсан" : "Сурсан гэж тэмдэглэх"}
        </button>
        <button type="button" onClick={() => setEditing((v) => !v)} className="btn btn-ghost !px-3 !py-2 text-sm">
          Засах
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`«${item.word}» үгийг устгах уу?`)) run(() => deletePersonalWord(item.id));
          }}
          disabled={pending}
          className="btn btn-ghost !px-3 !py-2 text-sm text-rose-300"
        >
          Устгах
        </button>
        {item.bestScore ? (
          <span className="ml-auto text-xs text-[var(--ink-subtle)]">Хамгийн сайн: {item.bestScore}</span>
        ) : null}
      </div>
      {error ? <p className="mt-2 text-sm text-rose-300">{error}</p> : null}
    </article>
  );
}

export default function PersonalWords({ items }: { items: PersonalWordItem[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter === "favorite" && !item.favorite) return false;
      if (filter === "learned" && !item.learned) return false;
      if (filter === "review" && !item.needsReview && item.learned) return false;
      return true;
    });
  }, [items, filter]);

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: `Бүгд (${items.length})` },
    { id: "favorite", label: "Дуртай" },
    { id: "learned", label: "Сурсан" },
    { id: "review", label: "Давтах" },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">🗂 Миний үгийн сан</span>
          <h2 className="mt-2 text-2xl font-black">Өөрийн үгс</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Өөрөө нэмсэн болон AI ярилцлагаас хадгалсан үгс. Сонсох, дуудлага шалгах, сурсан гэж тэмдэглэх боломжтой.
          </p>
        </div>
        <AddWordForm />
      </div>

      {items.length ? (
        <>
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`chip border px-3 py-1.5 transition ${
                  filter === f.id
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--ink)]"
                    : "border-[var(--line)] bg-white/5 text-[var(--ink-muted)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {filtered.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((item) => (
                <PersonalWordCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="card p-6 text-center text-sm text-[var(--ink-muted)]">Энэ шүүлтүүрт үг олдсонгүй.</div>
          )}
        </>
      ) : (
        <div className="card border-dashed p-6 text-center text-sm text-[var(--ink-muted)]">
          Хараахан үг нэмээгүй байна. «+ Шинэ үг нэмэх» товчоор эхлээрэй, эсвэл AI багштай ярилцах үед гарсан үгсээ энд
          хадгаарай.
        </div>
      )}
    </section>
  );
}
