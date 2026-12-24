"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { speak, useSpeech, type SpeechOutcome } from "@/lib/useSpeech";
import { useRecorder } from "@/lib/useRecorder";
import { speechLang, type Language } from "@/lib/languages";
import { LESSON_TYPE_INFO, type LessonExercise } from "@/lib/lesson-types";
import type { LessonDetail } from "@/lib/lessons";
import { completeLesson, type CompleteLessonState } from "@/app/(app)/lessons/actions";

type PronResult = {
  transcript: string;
  overall: number;
  label: string;
  accuracy: number;
  fluency: number;
  pronunciation: number;
  completeness: number;
  words: { word: string; heard?: string; status?: string; score: number; errorType?: string }[];
  feedback: string[];
};

function scoreColor(score: number) {
  if (score >= 85) return "text-emerald-300";
  if (score >= 70) return "text-sky-300";
  if (score >= 50) return "text-amber-300";
  return "text-rose-300";
}

function shuffleTokens(words: string[], salt: number): string[] {
  const list = words.map((word, i) => ({ word, key: (i + 1) * 7 + salt * 13 }));
  return list
    .sort((a, b) => ((a.key * 9301 + 49297) % 233280) - ((b.key * 9301 + 49297) % 233280))
    .map((item) => item.word);
}

function normalizeOrder(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function LessonPlayer({ lesson, language }: { lesson: LessonDetail; language: Language }) {
  const lang = speechLang(language);
  const exercises = lesson.exercises;
  const total = exercises.length;
  const typeInfo = LESSON_TYPE_INFO[lesson.type] ?? { label: lesson.type, icon: "📘" };

  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<number[]>(() => exercises.map(() => -1));
  const [selected, setSelected] = useState<number | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [orderChecked, setOrderChecked] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [engine, setEngine] = useState<"azure" | "gemini" | "nemo" | "browser" | null>(null);
  const [pronResult, setPronResult] = useState<PronResult | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completion, setCompletion] = useState<CompleteLessonState | null>(null);

  const current = exercises[index] ?? null;
  const autoStopRef = useRef<(blob: Blob) => void>(() => undefined);
  const recorder = useRecorder((blob) => autoStopRef.current(blob));
  const currentRef = useRef<LessonExercise | null>(current);
  currentRef.current = current;

  useEffect(() => {
    let active = true;
    fetch("/api/pronounce")
      .then((res) => res.json())
      .then((data: { azure?: boolean; gemini?: boolean; nemo?: boolean }) => {
        if (active) setEngine(data.azure ? "azure" : data.nemo ? "nemo" : data.gemini ? "gemini" : "browser");
      })
      .catch(() => {
        if (active) setEngine("browser");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSelected(null);
    setPicked([]);
    setOrderChecked(false);
    setMessage(null);
    setPronResult(null);
    recorder.setError(null);
    const ex = currentRef.current;
    if (ex?.kind === "listening") {
      const timer = setTimeout(() => speak(ex.audio, 0.8, lang), 350);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, lang]);

  const shuffled = useMemo(() => {
    if (!current || current.kind !== "order") return [];
    return shuffleTokens(current.words, index + 1);
  }, [current, index]);

  const recordScore = useCallback((value: number) => {
    setScores((prev) => {
      const next = [...prev];
      next[index] = Math.max(0, Math.min(100, Math.round(value)));
      return next;
    });
  }, [index]);

  const submitTranscript = useCallback(
    async (outcome: SpeechOutcome) => {
      const ex = currentRef.current;
      if (!ex || (ex.kind !== "speaking" && ex.kind !== "pronunciation")) return;
      setBusy(true);
      setMessage(null);
      try {
        const response = await fetch("/api/pronounce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: ex.text,
            transcript: outcome.transcript,
            durationMs: outcome.durationMs,
            kind: ex.text.trim().split(/\s+/).length === 1 ? "word" : "sentence",
            id: null,
          }),
        });
        const data = (await response.json()) as { result?: PronResult; error?: string };
        if (!response.ok || !data.result) throw new Error(data.error ?? "Оноо гаргаж чадсангүй.");
        setPronResult(data.result);
        recordScore(data.result.overall);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Алдаа гарлаа.");
      } finally {
        setBusy(false);
      }
    },
    [recordScore],
  );

  // Бичлэг 30 сек хүрч автоматаар зогсоход мөн илгээнэ.
  const speech = useSpeech(submitTranscript, lang);

  const submitAudio = useCallback(
    async (blob: Blob) => {
      const ex = currentRef.current;
      if (!ex || (ex.kind !== "speaking" && ex.kind !== "pronunciation")) return;
      setBusy(true);
      setMessage(null);
      try {
        const form = new FormData();
        form.append("audio", blob, "recording.wav");
        form.append("text", ex.text);
        form.append("kind", ex.text.trim().split(/\s+/).length === 1 ? "word" : "sentence");
        const response = await fetch("/api/pronounce", { method: "POST", body: form });
        const data = (await response.json()) as { result?: PronResult; error?: string };
        if (!response.ok || !data.result) throw new Error(data.error ?? "Оноо гаргаж чадсангүй.");
        setPronResult(data.result);
        recordScore(data.result.overall);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Алдаа гарлаа.");
      } finally {
        setBusy(false);
      }
    },
    [recordScore],
  );

  // Бичлэг 30 сек хүрч автоматаар зогсоход мөн илгээнэ.
  autoStopRef.current = (blob) => {
    void submitAudio(blob);
  };

  const handleRecord = async () => {
    if (busy) return;
    setMessage(null);
    if (engine === "browser") {
      if (speech.listening) speech.stop();
      else speech.start();
      return;
    }
    if (recorder.recording) {
      const blob = await recorder.stop();
      if (blob) await submitAudio(blob);
      else setMessage("Бичлэг хоосон байна. Дахин хэлээрэй.");
    } else {
      setPronResult(null);
      await recorder.start();
    }
  };

  const listening = engine === "browser" ? speech.listening : recorder.recording;
  const liveError = engine === "browser" ? speech.error : recorder.error;

  const answered =
    current && (current.kind === "speaking" || current.kind === "pronunciation")
      ? pronResult !== null
      : selected !== null || orderChecked;

  const goNext = async () => {
    if (index < total - 1) {
      setIndex((prev) => prev + 1);
      return;
    }
    // Finish lesson
    const valid = scores.map((s) => (s < 0 ? 0 : s));
    const overall = valid.length ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length) : 0;
    setCompleting(true);
    try {
      const result = await completeLesson({ lessonId: lesson.id, score: overall });
      if (!result.ok) {
        setMessage(result.error ?? "Үр дүнг хадгалж чадсангүй.");
        return;
      }
      setCompletion(result);
    } catch {
      setMessage("Үр дүнг хадгалж чадсангүй. Дахин оролдоно уу.");
    } finally {
      setCompleting(false);
    }
  };

  if (completion?.ok) {
    const valid = scores.map((s) => (s < 0 ? 0 : s));
    const overall = valid.length ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length) : 0;
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card mx-auto max-w-2xl space-y-5 p-6 text-center sm:p-8">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-emerald-400/30 to-[#6ec1ff]/20 text-4xl">
          🎉
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">Хичээл дууслаа</p>
          <h1 className="mt-1 text-2xl font-black sm:text-3xl">{lesson.title}</h1>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="soft p-4">
            <p className="text-xs text-[var(--ink-subtle)]">Оноо</p>
            <p className={`mt-1 text-3xl font-black ${scoreColor(overall)}`}>{overall}</p>
          </div>
          <div className="soft p-4">
            <p className="text-xs text-[var(--ink-subtle)]">XP</p>
            <p className="mt-1 text-3xl font-black text-amber-300">+{completion.xpEarned ?? 0}</p>
          </div>
          <div className="soft p-4">
            <p className="text-xs text-[var(--ink-subtle)]">Нийт XP</p>
            <p className="mt-1 text-3xl font-black text-[var(--accent)]">{completion.totalXp ?? "—"}</p>
          </div>
        </div>
        <p className="text-sm text-[var(--ink-muted)]">
          {completion.firstTime ? "Энэ хичээлийг анх удаа дуусгалаа. Дараагийн хичээл нээгдлээ." : "Дахин давтаж оноогоо баталгаажууллаа."}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {completion.nextSlug ? (
            <Link href={`/lessons/${completion.nextSlug}`} className="btn btn-primary !px-5 !py-2.5 text-sm">
              Дараагийн хичээл →
            </Link>
          ) : null}
          <Link href="/lessons" className="btn btn-ghost !px-5 !py-2.5 text-sm">
            Хичээлийн жагсаалт
          </Link>
          <Link href="/dashboard" className="btn btn-ghost !px-5 !py-2.5 text-sm">
            Хяналт руу
          </Link>
        </div>
      </motion.div>
    );
  }

  if (!current) {
    return (
      <div className="card mx-auto max-w-2xl p-8 text-center text-sm text-[var(--ink-muted)]">
        Энэ хичээлд дасгал олдсонгүй. <Link href="/lessons" className="text-[var(--accent)]">Хичээл рүү буцах</Link>
      </div>
    );
  }

  const progressPct = Math.round(((index + (answered ? 1 : 0)) / total) * 100);
  const isLast = index === total - 1;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/lessons" className="text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
          ← Хичээлүүд
        </Link>
        <span className="chip bg-white/5 text-[var(--ink-muted)]">
          {typeInfo.icon} {typeInfo.label} · {lesson.level} · +{lesson.xp} XP
        </span>
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--ink-subtle)]">
          <span>
            {index + 1} / {total}
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#7c8cff] to-[#6ec1ff] transition-all duration-300"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>
      </div>

      <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card space-y-5 p-5 sm:p-6">
        {current.kind === "vocab" ? (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-subtle)]">Энэ үгийн утга юу вэ?</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="word">{current.prompt}</p>
                <button type="button" onClick={() => speak(current.prompt, 0.8, lang)} className="btn btn-ghost !px-3 !py-2 text-sm">
                  🔊 Сонсох
                </button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {current.choices.map((choice, i) => {
                const chosen = selected === i;
                const isAnswer = i === current.answer;
                const showState = selected !== null;
                return (
                  <button
                    key={`${choice}-${i}`}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => {
                      setSelected(i);
                      recordScore(i === current.answer ? 100 : 0);
                    }}
                    className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                      showState
                        ? isAnswer
                          ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-100"
                          : chosen
                            ? "border-rose-400/60 bg-rose-500/15 text-rose-100"
                            : "border-[var(--line)] bg-white/5 text-[var(--ink-subtle)]"
                        : "border-[var(--line)] bg-white/5 text-[var(--ink)] hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10"
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
            {selected !== null ? (
              <div className="soft p-3 text-sm">
                <p className={selected === current.answer ? "font-semibold text-emerald-300" : "font-semibold text-rose-300"}>
                  {selected === current.answer ? "✅ Зөв!" : `❌ Зөв хариулт: ${current.translation}`}
                </p>
                {current.example ? (
                  <p className="mt-1 text-[var(--ink-muted)]">
                    “{current.example}” — {current.exampleMn}
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}

        {current.kind === "listening" ? (
          <>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-subtle)]">🎧 Сонсоод хариулна уу</p>
              <button
                type="button"
                onClick={() => speak(current.audio, 0.8, lang)}
                className="mx-auto mt-4 grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-[#3d7dff] to-[#6ec1ff] text-4xl text-[#04101f] transition hover:brightness-110"
                aria-label="Дахин сонсох"
              >
                🔊
              </button>
              <p className="mt-2 text-xs text-[var(--ink-subtle)]">Дарж дахин сонсоно уу</p>
              <p className="mt-3 text-sm text-[var(--ink-muted)]">{current.question}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {current.choices.map((choice, i) => {
                const chosen = selected === i;
                const isAnswer = i === current.answer;
                const showState = selected !== null;
                return (
                  <button
                    key={`${choice}-${i}`}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => {
                      setSelected(i);
                      recordScore(i === current.answer ? 100 : 0);
                    }}
                    className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                      showState
                        ? isAnswer
                          ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-100"
                          : chosen
                            ? "border-rose-400/60 bg-rose-500/15 text-rose-100"
                            : "border-[var(--line)] bg-white/5 text-[var(--ink-subtle)]"
                        : "border-[var(--line)] bg-white/5 text-[var(--ink)] hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10"
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
            {selected !== null ? (
              <p className={`text-sm font-semibold ${selected === current.answer ? "text-emerald-300" : "text-rose-300"}`}>
                {selected === current.answer ? "✅ Зөв!" : `❌ Зөв хариулт: ${current.translation}`} · Сонсогдсон үг: “{current.audio}”
              </p>
            ) : null}
          </>
        ) : null}

        {current.kind === "grammar" ? (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-subtle)]">Дутуу хэсгийг нөхөөрэй</p>
              <p className="mt-2 text-xl font-bold leading-relaxed">{current.sentence}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {current.choices.map((choice, i) => {
                const chosen = selected === i;
                const isAnswer = i === current.answer;
                const showState = selected !== null;
                return (
                  <button
                    key={`${choice}-${i}`}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => {
                      setSelected(i);
                      recordScore(i === current.answer ? 100 : 0);
                    }}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      showState
                        ? isAnswer
                          ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-100"
                          : chosen
                            ? "border-rose-400/60 bg-rose-500/15 text-rose-100"
                            : "border-[var(--line)] bg-white/5 text-[var(--ink-subtle)]"
                        : "border-[var(--line)] bg-white/5 text-[var(--ink)] hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10"
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
            {selected !== null ? (
              <div className={`soft p-3 text-sm ${selected === current.answer ? "text-emerald-200" : "text-rose-200"}`}>
                <p className="font-semibold">{selected === current.answer ? "✅ Зөв!" : "❌ Дахин санаарай:"}</p>
                <p className="mt-1 text-[var(--ink-muted)]">
                  {current.sentence.replace("___", current.choices[current.answer])} — {current.explanationMn}
                </p>
              </div>
            ) : null}
          </>
        ) : null}

        {current.kind === "order" ? (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-subtle)]">Үгсийг зөв дарааллаар байрлуул</p>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">Орчуулга: {current.translation}</p>
            </div>
            <div className="flex min-h-[64px] flex-wrap items-center gap-2 rounded-xl border border-dashed border-[var(--line)] bg-white/5 p-3">
              {picked.length ? (
                picked.map((tokenIndex, pos) => (
                  <button
                    key={`${tokenIndex}-${pos}`}
                    type="button"
                    disabled={orderChecked}
                    onClick={() => setPicked((prev) => prev.filter((_, idx) => idx !== pos))}
                    className="chip border border-[var(--accent)]/50 bg-[var(--accent)]/15 px-3 py-2 text-sm text-[var(--ink)]"
                  >
                    {shuffled[tokenIndex]}
                  </button>
                ))
              ) : (
                <span className="text-sm text-[var(--ink-subtle)]">Доорх үгсээс дарж энд нэмнэ үү</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {shuffled.map((word, tokenIndex) => {
                const used = picked.includes(tokenIndex);
                return (
                  <button
                    key={`${word}-${tokenIndex}`}
                    type="button"
                    disabled={used || orderChecked}
                    onClick={() => setPicked((prev) => [...prev, tokenIndex])}
                    className={`rounded-xl border px-3 py-2 text-sm transition ${
                      used
                        ? "border-[var(--line)] bg-white/5 text-[var(--ink-subtle)] opacity-40"
                        : "border-[var(--line)] bg-white/5 text-[var(--ink)] hover:border-[var(--accent)]/60"
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
            {!orderChecked ? (
              <button
                type="button"
                disabled={picked.length !== shuffled.length}
                onClick={() => {
                  const candidate = picked.map((tokenIndex) => shuffled[tokenIndex]).join(" ");
                  const ok = normalizeOrder(candidate) === normalizeOrder(current.answer);
                  setOrderChecked(true);
                  recordScore(ok ? 100 : 0);
                }}
                className="btn btn-primary !px-5 !py-2.5 text-sm"
              >
                Шалгах
              </button>
            ) : (
              <div className="soft p-3 text-sm">
                <p className={normalizeOrder(picked.map((tokenIndex) => shuffled[tokenIndex]).join(" ")) === normalizeOrder(current.answer) ? "font-semibold text-emerald-300" : "font-semibold text-rose-300"}>
                  {normalizeOrder(picked.map((tokenIndex) => shuffled[tokenIndex]).join(" ")) === normalizeOrder(current.answer)
                    ? "✅ Зөв өгүүлбэр!"
                    : "❌ Зөв дараалал:"}
                </p>
                <p className="mt-1 text-[var(--ink-muted)]">{current.answer}</p>
              </div>
            )}
          </>
        ) : null}

        {current.kind === "speaking" || current.kind === "pronunciation" ? (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-subtle)]">
                {current.kind === "pronunciation" ? "🗣 Дуудлага" : "🎙 Яриа"} · чанга, тод хэлээрэй
              </p>
              <p className={current.kind === "pronunciation" ? "word mt-2" : "mt-2 text-xl font-bold leading-relaxed sm:text-2xl"}>
                {current.text}
              </p>
              {current.translation ? <p className="mt-1 text-sm text-[var(--ink-muted)]">{current.translation}</p> : null}
              {current.kind === "speaking" && current.tip ? (
                <p className="mt-2 text-xs text-[var(--accent)]">💡 {current.tip}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => speak(current.text, 0.85, lang)} className="btn btn-ghost !px-4 !py-2 text-sm">
                🔊 Зөвийг сонсох
              </button>
              <button
                type="button"
                onClick={handleRecord}
                disabled={busy || (engine === "browser" && !speech.supported)}
                className={`btn ${listening ? "btn-record pulse" : "btn-primary"} !px-5 !py-2.5`}
              >
                {listening ? "⏹ Зогсоох" : busy ? "Шинжилж байна…" : pronResult ? "🎙 Дахин хэлэх" : "🎙 Хэлж эхлэх"}
              </button>
              {!pronResult && message ? <span className="text-sm text-rose-300">{message}</span> : null}
            </div>

            {engine === "browser" ? (
              <p className="text-xs text-[var(--ink-subtle)]">
                Оноог хөтчийн яриа таних системээр гаргаж байна. Chrome эсвэл Edge ашиглана уу.
              </p>
            ) : engine === "nemo" ? (
              <p className="text-xs text-[var(--ink-subtle)]">Бичлэгийг NVIDIA NeMo (Parakeet) сонсоод, үг тус бүрээр үнэлнэ.</p>
            ) : engine === "gemini" ? (
              <p className="text-xs text-[var(--ink-subtle)]">Бичлэгийг Gemini сонсоод, үг тус бүрээр үнэлнэ.</p>
            ) : null}
            {listening && engine !== "browser" ? (
              <p className="text-sm text-rose-200">
                🎙 Бичиж байна… хэлээд ⏹ Зогсоох товч дарна уу. 30 сек хүрвэл автоматаар илгээнэ.
              </p>
            ) : null}
            {engine === "browser" && speech.interim ? (
              <p className="text-sm text-[var(--ink-muted)]">Сонсогдож байна: {speech.interim}</p>
            ) : null}
            {liveError ? <p className="text-sm text-amber-300">{liveError}</p> : null}

            {pronResult ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="soft space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <p className={`text-3xl font-black ${scoreColor(pronResult.overall)}`}>{pronResult.overall}</p>
                  <div>
                    <p className={`text-sm font-semibold ${scoreColor(pronResult.overall)}`}>{pronResult.label}</p>
                    <p className="text-xs text-[var(--ink-subtle)]">Сонсогдсон: “{pronResult.transcript || "—"}”</p>
                  </div>
                  <p className="ml-auto text-xs text-[var(--ink-muted)]">
                    {pronResult.overall >= 60 ? "✅ Дасгал давсан" : "Дахин оролдож оноогоо ахиулаарай"}
                  </p>
                </div>
                {pronResult.words.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {pronResult.words.map((word, i) => (
                      <button
                        key={`${word.word}-${i}`}
                        type="button"
                        onClick={() => speak(word.word, 0.75, lang)}
                        className={`rounded-md px-2 py-0.5 text-xs ${
                          word.score >= 80
                            ? "bg-emerald-500/15 text-emerald-200"
                            : word.score >= 60
                              ? "bg-amber-500/15 text-amber-200"
                              : "bg-rose-500/15 text-rose-200"
                        }`}
                        title={word.heard ? `Сонсогдсон: ${word.heard}` : "Сонсох"}
                      >
                        {word.word} {word.score}
                      </button>
                    ))}
                  </div>
                ) : null}
                {pronResult.feedback.length ? (
                  <ul className="space-y-1 text-xs text-[var(--ink-muted)]">
                    {pronResult.feedback.slice(0, 3).map((line, i) => (
                      <li key={i}>• {line}</li>
                    ))}
                  </ul>
                ) : null}
              </motion.div>
            ) : null}
          </>
        ) : null}

      </motion.div>

      {message && !(current.kind === "speaking" || current.kind === "pronunciation") ? (
        <p className="text-sm text-rose-300">{message}</p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-[var(--ink-subtle)]">
          {scores
            .slice(0, index + 1)
            .map((score, i) => (score >= 0 ? (score >= 60 ? "✅" : "⚪") : "⚪"))
            .join(" ")}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!answered && (current.kind === "speaking" || current.kind === "pronunciation") ? (
            <span className="text-xs text-[var(--ink-subtle)]">Эхлээд хэлж, оноо авна уу</span>
          ) : null}
          <button
            type="button"
            onClick={goNext}
            disabled={!answered || completing || listening}
            className="btn btn-primary !px-5 !py-2.5 text-sm"
          >
            {completing ? "Хадгалж байна…" : isLast ? "Хичээл дуусгах ✓" : "Дараах →"}
          </button>
        </div>
      </div>
    </div>
  );
}
