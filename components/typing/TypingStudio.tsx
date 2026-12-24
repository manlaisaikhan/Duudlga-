"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { speak } from "@/lib/useSpeech";
import { languageInfo, speechLang, type Language } from "@/lib/languages";
import { saveTyping } from "@/app/(app)/typing/actions";
import type { TypingSentence, TypingWord } from "@/lib/typing";

type Tab = "word" | "sentence" | "spacing";
type Mode = "follow" | "dictation";
type TypingItem = { id: string | null; text: string; translation: string };

type Result = {
  score: number;
  chars: number;
  mistakes: number;
  seconds: number;
  cpm: number;
  saved: boolean;
  saving: boolean;
  error?: string;
};

const EN_LENGTH: Record<string, [number, number]> = {
  A1: [3, 4],
  A2: [5, 5],
  B1: [6, 6],
  B2: [7, 7],
  C1: [8, 9],
  C2: [10, 12],
};

let englishWordsPromise: Promise<string[]> | null = null;

function loadEnglishWords(): Promise<string[]> {
  if (!englishWordsPromise) {
    englishWordsPromise = fetch("/english-words/words_alpha.txt")
      .then((response) => {
        if (!response.ok) throw new Error("english-words ачаалж чадсангүй");
        return response.text();
      })
      .then((text) =>
        text
          .split(/\r?\n/)
          .map((w) => w.trim().toLowerCase())
          .filter((w) => /^[a-z]+$/.test(w)),
      )
      .catch((error) => {
        englishWordsPromise = null;
        throw error;
      });
  }
  return englishWordsPromise;
}

function pickWords(all: string[], level: string, count: number): string[] {
  const [min, max] = EN_LENGTH[level] ?? [5, 6];
  const pool = all.filter((w) => w.length >= min && w.length <= max);
  if (!pool.length) return [];
  const day = Math.floor(Date.now() / 86400000);
  let seed = (day * 2654435761 + min * 97) >>> 0;
  const picked = new Set<string>();
  for (let i = 0; picked.size < Math.min(count, pool.length) && i < pool.length * 2; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    picked.add(pool[seed % pool.length]);
  }
  return [...picked];
}

function scoreColor(score: number) {
  if (score >= 85) return "text-emerald-300";
  if (score >= 70) return "text-sky-300";
  if (score >= 50) return "text-amber-300";
  return "text-rose-300";
}

export default function TypingStudio({
  words,
  sentences,
  language,
  level,
}: {
  words: TypingWord[];
  sentences: TypingSentence[];
  language: Language;
  level: string;
}) {
  const lang = languageInfo(language);
  const langCode = speechLang(language);
  const isKorean = language === "KOREAN";

  const [tab, setTab] = useState<Tab>("word");
  const [mode, setMode] = useState<Mode>("follow");
  const [extraWords, setExtraWords] = useState<string[]>([]);
  const [extraError, setExtraError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [reveal, setReveal] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const spacingItems = useMemo(
    () =>
      sentences
        .filter((s) => /\s/.test(s.text))
        .map((s) => ({ id: s.id, text: s.text, translation: s.translation })),
    [sentences],
  );
  const spacingCount = spacingItems.length;

  useEffect(() => {
    if (language !== "ENGLISH") return;
    let active = true;
    loadEnglishWords()
      .then((all) => {
        if (active) setExtraWords(pickWords(all, level, 25));
      })
      .catch(() => {
        if (active) setExtraError("english-words жагсаалтыг ачаалж чадсангүй.");
      });
    return () => {
      active = false;
    };
  }, [language, level]);

  const items = useMemo<TypingItem[]>(() => {
    if (tab === "word") {
      const base = words.map((w) => ({ id: w.id, text: w.text, translation: w.translation }));
      if (language !== "ENGLISH" || !extraWords.length) return base;
      const known = new Set(base.map((w) => w.text.toLowerCase()));
      const extra = extraWords
        .filter((w) => !known.has(w))
        .map((w) => ({ id: null, text: w, translation: "" }));
      return [...base, ...extra];
    }
    if (tab === "sentence") {
      return sentences.map((s) => ({ id: s.id, text: s.text, translation: s.translation }));
    }
    return spacingItems;
  }, [tab, words, sentences, extraWords, language, spacingItems]);

  const item = items[index] ?? null;
  const target = item?.text ?? "";
  const promptText = tab === "spacing" ? target.replace(/\s+/g, "") : target;
  const hideTarget = mode === "dictation" && tab !== "spacing" && !result;

  const resetItem = useCallback(() => {
    setTyped("");
    setResult(null);
    setStartedAt(null);
    setHint(null);
    setHintError(null);
    setReveal(false);
  }, []);

  useEffect(() => {
    setIndex(0);
    resetItem();
  }, [tab, mode, resetItem]);

  useEffect(() => {
    if (!result) inputRef.current?.focus();
  }, [index, tab, result]);

  const finish = useCallback(
    (text: string) => {
      if (!item) return;
      const seconds = Math.max(0.1, (performance.now() - (startedAt ?? performance.now())) / 1000);
      let correct = 0;
      for (let i = 0; i < target.length; i++) {
        if (text[i] === target[i]) correct++;
      }
      const score = target.length ? Math.round((correct / target.length) * 100) : 0;
      const base: Result = {
        score,
        chars: target.length,
        mistakes: target.length - correct,
        seconds,
        cpm: Math.round(correct / (seconds / 60)),
        saved: false,
        saving: true,
      };
      setResult(base);

      const elementId = item.id;
      saveTyping({
        kind: tab === "spacing" ? "sentence" : tab,
        elementId,
        text: target,
        score,
      })
        .then((res) => {
          setResult((prev) =>
            prev
              ? {
                  ...prev,
                  saving: false,
                  saved: res.ok,
                  error: res.ok ? undefined : (res.error ?? "Хадгалж чадсангүй."),
                }
              : prev,
          );
        })
        .catch(() => {
          setResult((prev) =>
            prev ? { ...prev, saving: false, saved: false, error: "Хадгалж чадсангүй. Дахин оролдоно уу." } : prev,
          );
        });
    },
    [item, startedAt, target, tab],
  );

  const onChange = (value: string) => {
    if (!item || result) return;
    if (!startedAt) setStartedAt(performance.now());
    const next = value.slice(0, target.length);
    setTyped(next);
    if (next.length === target.length) finish(next);
  };

  const goNext = () => {
    if (!items.length) return;
    setIndex((prev) => (prev + 1) % items.length);
    resetItem();
  };

  const askSpacing = async () => {
    if (!item) return;
    setHintLoading(true);
    setHintError(null);
    setHint(null);
    try {
      const response = await fetch("/api/spacing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: promptText }),
      });
      const data = (await response.json()) as { text?: string; error?: string };
      if (!response.ok || !data.text) throw new Error(data.error ?? "Тусламж авч чадсангүй.");
      setHint(data.text);
    } catch (error) {
      setHintError(
        error instanceof Error
          ? `${error.message} Та «Хариулт харах» товчоор зөв зайг харж болно.`
          : "Тусламж авч чадсангүй.",
      );
    } finally {
      setHintLoading(false);
    }
  };

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "word", label: "Үг", count: words.length + (language === "ENGLISH" ? extraWords.length : 0) },
    { id: "sentence", label: "Өгүүлбэр", count: sentences.length },
    ...(isKorean ? [{ id: "spacing" as Tab, label: "띄어쓰기 (зай)", count: spacingCount }] : []),
  ];

  const percent = result ? Math.min(100, Math.max(0, result.score)) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">Бичих дасгал</h1>
          <p className="mt-1 text-sm text-slate-400">
            {lang.flag} {lang.name} хэл · {level} түвшин. Үг, өгүүлбэрийг харж эсвэл сонсоод бичнэ. Оноо, XP автоматаар
            хадгалагдана.
          </p>
        </div>
        <span className="chip bg-white/5 text-slate-300">
          {lang.flag} {lang.name} · {level}
        </span>
      </header>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            disabled={!t.count && t.id !== "word"}
            className={`chip border px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40 ${
              tab === t.id
                ? "border-[#6ec1ff]/60 bg-[#6ec1ff]/15 text-white"
                : "border-white/10 bg-white/5 text-slate-300"
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
        {tab !== "spacing" ? (
          <div className="ml-auto flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
            {(["follow", "dictation"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg px-3 py-1 text-xs transition ${
                  mode === m ? "bg-[#6ec1ff]/20 font-semibold text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                {m === "follow" ? "Харж бичих" : "Сонсоод бичих"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {extraError ? <p className="text-xs text-amber-300">{extraError}</p> : null}

      {!item ? (
        <div className="card p-8 text-center text-sm text-slate-400">
          Энэ түвшинд {tab === "word" ? "үг" : "өгүүлбэр"} олдсонгүй. Хэл эсвэл түвшнээ солино уу.
        </div>
      ) : (
        <motion.div key={`${tab}-${index}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              {index + 1} / {items.length} · {tab === "word" ? "Үг" : tab === "sentence" ? "Өгүүлбэр" : "Зай тавих"}
            </span>
            {result ? <span className={scoreColor(result.score)}>{result.score} оноо</span> : <span>Бичиж эхэл</span>}
          </div>

          {tab === "spacing" ? (
            <div className="mt-4">
              <p className="text-xs uppercase tracking-wider text-slate-500">Зөв зай тавьж бичээрэй</p>
              <p className="mt-1 break-keep text-2xl font-bold leading-relaxed">{promptText}</p>
            </div>
          ) : null}

          <div className="mt-4">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              {tab === "spacing"
                ? "Хариулт (зайтай)"
                : mode === "dictation"
                  ? "Сонсоод бичээрэй"
                  : "Доорхыг бичээрэй"}
            </p>

            {hideTarget ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => speak(target, 0.85, langCode)}
                  className="btn btn-primary !px-4 !py-2 text-sm"
                >
                  🔊 Сонсох
                </button>
                {result ? null : (
                  <span className="text-xs text-slate-500">Товчийг хэдэн ч удаа дарж болно. Бичихэд хэсэг бүр өнгөөр ялгарна.</span>
                )}
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap gap-x-1 gap-y-2 text-2xl font-bold leading-relaxed" lang={isKorean ? "ko" : "en"}>
                {tab === "spacing" && !reveal && !result ? (
                  <span className="text-slate-500">Зайг нь өөрөө тавиад доор бичээрэй… ({promptText.length} үсэг)</span>
                ) : (
                  [...target].map((char, i) => {
                    const state =
                      result || i < typed.length
                        ? (typed[i] ?? "") === char
                          ? "correct"
                          : "wrong"
                        : i === typed.length
                          ? "current"
                          : "pending";
                    return (
                      <span
                        key={`${char}-${i}`}
                        className={
                          state === "correct"
                            ? "text-emerald-300"
                            : state === "wrong"
                              ? "rounded bg-rose-500/20 text-rose-300 underline decoration-rose-400"
                              : state === "current"
                                ? "rounded bg-[#6ec1ff]/25 px-0.5 text-white"
                                : "text-slate-500"
                        }
                      >
                        {char === " " ? "\u00A0" : char}
                      </span>
                    );
                  })
                )}
              </div>
            )}

            {item.translation && !hideTarget ? (
              <p className="mt-2 text-sm text-slate-400">{item.translation}</p>
            ) : null}
            {item.translation && hideTarget ? (
              <p className="mt-2 text-sm text-slate-400">Утга: {item.translation}</p>
            ) : null}
          </div>

          <div className="mt-4">
            <input
              ref={inputRef}
              value={typed}
              onChange={(e) => onChange(e.target.value)}
              disabled={!!result}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              lang={isKorean ? "ko" : "en"}
              placeholder={
                tab === "spacing"
                  ? "Зайтайгаар бичээрэй…"
                  : mode === "dictation"
                    ? "Сонссон зүйлээ бичээрэй…"
                    : "Энд бичнэ үү…"
              }
              className="w-full rounded-2xl border border-white/10 bg-[#081426] px-4 py-3 text-lg outline-none transition focus:border-[#6ec1ff]/60 disabled:opacity-70"
            />
          </div>

          {result ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl bg-white/5 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">Оноо</p>
                  <p className={`text-3xl font-black ${scoreColor(result.score)}`}>{result.score}</p>
                </div>
                <div className="min-w-[140px] flex-1">
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#7c8cff] to-[#6ec1ff]"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {result.chars - result.mistakes}/{result.chars} үсэг зөв · {result.mistakes} алдаа · {result.seconds.toFixed(1)} сек ·{" "}
                    {result.cpm} үсэг/мин
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  {result.saving ? "Хадгалж байна…" : result.saved ? "+5 XP хадгалсан" : (result.error ?? "")}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={resetItem} className="btn btn-ghost !px-4 !py-2 text-sm">
                  ↻ Дахин оролдох
                </button>
                <button type="button" onClick={goNext} className="btn btn-primary !px-4 !py-2 text-sm">
                  Дараах →
                </button>
                {tab === "spacing" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setReveal(true);
                    }}
                    className="btn btn-ghost !px-4 !py-2 text-sm"
                  >
                    Хариулт харах
                  </button>
                ) : null}
              </div>
            </motion.div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {!hideTarget && tab !== "word" ? (
              <button
                type="button"
                onClick={() => speak(target, 0.85, langCode)}
                className="btn btn-ghost !px-4 !py-2 text-sm"
              >
                🔊 Сонсох
              </button>
            ) : null}
            {tab === "word" && !hideTarget ? (
              <button
                type="button"
                onClick={() => speak(target, 0.85, langCode)}
                className="btn btn-ghost !px-4 !py-2 text-sm"
              >
                🔊 Сонсох
              </button>
            ) : null}
            {tab === "spacing" ? (
              <>
                <button
                  type="button"
                  onClick={askSpacing}
                  disabled={hintLoading}
                  className="btn btn-ghost !px-4 !py-2 text-sm"
                >
                  {hintLoading ? "PyKoSpacing бодож байна…" : "🤖 PyKoSpacing тусламж"}
                </button>
                <button
                  type="button"
                  onClick={() => setReveal((prev) => !prev)}
                  className="btn btn-ghost !px-4 !py-2 text-sm"
                >
                  {reveal ? "Хариултыг нуух" : "Хариулт харах"}
                </button>
              </>
            ) : null}
            <button type="button" onClick={goNext} className="btn btn-ghost ml-auto !px-4 !py-2 text-sm">
              Дараах →
            </button>
          </div>

          {hint ? (
            <p className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
              <span className="font-semibold">PyKoSpacing санал:</span> {hint}
            </p>
          ) : null}
          {hintError ? (
            <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
              {hintError}
            </p>
          ) : null}
        </motion.div>
      )}
    </div>
  );
}
