"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { speak, useSpeech, type SpeechOutcome } from "@/lib/useSpeech";
import { useRecorder } from "@/lib/useRecorder";
import { speechLang, type Language } from "@/lib/languages";
import type { PracticeItem } from "@/lib/practice";

type ScoreResult = {
  provider: string;
  transcript: string;
  overall: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  pronunciation: number;
  label: string;
  words: { word: string; heard?: string; status?: string; score: number; errorType?: string }[];
  phonemes: { phoneme: string; score: number }[];
  feedback: string[];
};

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

function scoreColor(score: number) {
  if (score >= 85) return "text-emerald-300";
  if (score >= 70) return "text-sky-300";
  if (score >= 50) return "text-amber-300";
  return "text-rose-300";
}

function ScoreRing({ score }: { score: number }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  return (
    <div className="relative grid h-32 w-32 place-items-center">
      <svg viewBox="0 0 110 110" className="h-32 w-32 -rotate-90">
        <circle cx="55" cy="55" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
        <circle
          cx="55"
          cy="55"
          r={radius}
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c8cff" />
            <stop offset="100%" stopColor="#6ec1ff" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className={`text-3xl font-black ${scoreColor(score)}`}>{score}</p>
        <p className="text-[10px] uppercase tracking-widest text-slate-500">/ 100</p>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className={`font-semibold ${scoreColor(value)}`}>{value}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-[#7c8cff] to-[#6ec1ff]" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

export default function PracticeStudio({
  sentences,
  words,
  level,
  language = "ENGLISH",
}: {
  sentences: PracticeItem[];
  words: PracticeItem[];
  level: string;
  language?: Language;
}) {
  const lang = speechLang(language);
  const [mode, setMode] = useState<"sentence" | "word">(sentences.length ? "sentence" : "word");
  const [index, setIndex] = useState(0);
  const [engine, setEngine] = useState<"azure" | "gemini" | "nemo" | "browser" | null>(null);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [best, setBest] = useState(0);

  const list = mode === "sentence" ? sentences : words;
  const item = list[index] ?? null;

  const autoStopRef = useRef<(blob: Blob) => void>(() => undefined);
  const recorder = useRecorder((blob) => autoStopRef.current(blob));

  const submitTranscript = useCallback(
    async (outcome: SpeechOutcome) => {
      if (!item) return;
      setBusy(true);
      setMessage(null);
      try {
        const response = await fetch("/api/pronounce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: item.text,
            transcript: outcome.transcript,
            durationMs: outcome.durationMs,
            kind: item.kind,
            id: item.id,
          }),
        });
        const data = (await response.json()) as { result?: ScoreResult; error?: string };
        if (!response.ok || !data.result) throw new Error(data.error ?? "Оноо гаргаж чадсангүй.");
        setResult(data.result);
        setBest((prev) => Math.max(prev, data.result?.overall ?? 0));
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Алдаа гарлаа.");
      } finally {
        setBusy(false);
      }
    },
    [item],
  );

  const speech = useSpeech(submitTranscript, lang);

  useEffect(() => {
    let active = true;
    fetch("/api/pronounce")
      .then((res) => res.json())
      .then((data: { azure?: boolean; gemini?: boolean; nemo?: boolean }) => {
        if (active) setEngine(data.azure ? "azure" : data.nemo ? "nemo" : data.gemini ? "gemini" : "browser");
      })
      .catch(() => setEngine("browser"));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setIndex(0);
    setResult(null);
    setMessage(null);
    setBest(0);
  }, [mode]);

  const sendAudio = useCallback(
    async (blob: Blob) => {
      if (!item) return;
      setBusy(true);
      setMessage(null);
      try {
        const form = new FormData();
        form.append("audio", blob, "recording.wav");
        form.append("text", item.text);
        form.append("kind", item.kind);
        form.append("id", item.id);
        const response = await fetch("/api/pronounce", { method: "POST", body: form });
        const data = (await response.json()) as { result?: ScoreResult; error?: string };
        if (!response.ok || !data.result) throw new Error(data.error ?? "Оноо гаргаж чадсангүй.");
        setResult(data.result);
        setBest((prev) => Math.max(prev, data.result?.overall ?? 0));
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Алдаа гарлаа.");
      } finally {
        setBusy(false);
      }
    },
    [item],
  );

  // Бичлэг 30 сек хүрч автоматаар зогсоход мөн илгээнэ.
  autoStopRef.current = (blob) => {
    void sendAudio(blob);
  };

  const handleRecord = async () => {
    if (busy) return;
    setResult(null);
    setMessage(null);
    if (engine === "browser") {
      if (speech.listening) speech.stop();
      else speech.start();
      return;
    }
    if (recorder.recording) {
      const blob = await recorder.stop();
      if (blob) await sendAudio(blob);
      else setMessage("Бичлэг хоосон байна. Дахин хэлээрэй.");
    } else {
      await recorder.start();
    }
  };

  const goNext = () => {
    if (!list.length) return;
    setIndex((prev) => (prev + 1) % list.length);
    setResult(null);
    setMessage(null);
    setBest(0);
  };

  const listening = engine === "browser" ? speech.listening : recorder.recording;
  const liveError = engine === "browser" ? speech.error : recorder.error;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">Дуудлагын дасгал</h1>
          <p className="mt-1 text-sm text-slate-400">
            {level} түвшний өгүүлбэр, үгийг уншиж, AI үнэлгээ авна. Оноо таны бүртгэлд хадгалагдана.
          </p>
        </div>
        <span className={`chip ${engine && engine !== "browser" ? "bg-emerald-500/15 text-emerald-300" : "bg-white/5 text-slate-300"}`}>
          {engine === null
            ? "Шалгаж байна…"
            : engine === "azure"
              ? "Azure AI үнэлгээ"
              : engine === "nemo"
                ? "NVIDIA NeMo танилт"
                : engine === "gemini"
                  ? "Gemini AI үнэлгээ"
                  : "Хөтчийн танилт"}
        </span>
      </header>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setMode("sentence")}
          disabled={!sentences.length}
          className={`chip border px-3 py-1.5 ${mode === "sentence" ? "border-[#6ec1ff]/60 bg-[#6ec1ff]/15 text-white" : "border-white/10 bg-white/5 text-slate-300"}`}
        >
          Өгүүлбэр ({sentences.length})
        </button>
        <button
          onClick={() => setMode("word")}
          disabled={!words.length}
          className={`chip border px-3 py-1.5 ${mode === "word" ? "border-[#6ec1ff]/60 bg-[#6ec1ff]/15 text-white" : "border-white/10 bg-white/5 text-slate-300"}`}
        >
          Үг ({words.length})
        </button>
      </div>

      {!item ? (
        <div className="card p-8 text-center text-sm text-slate-400">
          Энэ түвшинд {mode === "sentence" ? "өгүүлбэр" : "үг"} олдсонгүй. Түвшнээ солино уу.
        </div>
      ) : (
        <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              {index + 1} / {list.length} · {CATEGORY_LABELS[item.category] ?? item.category}
            </span>
            <span>{item.bestScore ? `Хамгийн сайн: ${item.bestScore}` : "Шинэ дасгал"}</span>
          </div>

          <p className={item.kind === "sentence" ? "mt-4 text-2xl font-bold leading-snug" : "word mt-4"}>{item.text}</p>
          {item.ipa ? <p className="mt-1 font-mono text-sm text-[#6ec1ff]">/{item.ipa}/</p> : null}
          {item.mnPronunciation ? <p className="mt-1 text-sm text-[#c9d9ff]">{item.mnPronunciation}</p> : null}
          <p className="mt-2 text-slate-300">{item.translation}</p>
          {item.example ? (
            <p className="mt-3 text-sm italic text-slate-500">
              “{item.example}” — {item.exampleTranslation}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => speak(item.text, 0.85, lang)} className="btn btn-ghost !px-4 !py-2 text-sm">
              🔊 Сонсох
            </button>
            <button
              type="button"
              onClick={handleRecord}
              disabled={busy || (engine === "browser" && !speech.supported)}
              className={`btn ${listening ? "btn-record pulse" : "btn-primary"} !px-5 !py-2.5`}
            >
              {listening ? "⏹ Зогсоох" : busy ? "Шинжилж байна…" : "🎙 Хэлж эхлэх"}
            </button>
            <button type="button" onClick={goNext} className="btn btn-ghost !px-4 !py-2 text-sm">
              Дараах →
            </button>
            {best ? <span className="ml-auto text-sm text-emerald-300">Энэ удаагийн дээд: {best}</span> : null}
          </div>

          {listening && engine !== "browser" ? (
            <p className="mt-3 text-sm text-rose-200">
              🎙 Бичиж байна… хэлээд ⏹ Зогсоох товч дарна уу. 30 сек хүрвэл автоматаар илгээнэ.
            </p>
          ) : null}
          {engine === "browser" ? (
            <p className="mt-3 text-xs text-slate-500">
              AI үнэлгээ тохируулаагүй тул оноог хөтчийн яриа таних системээр гаргаж байна. Chrome эсвэл Edge ашиглана уу.
            </p>
          ) : null}
          {engine === "nemo" ? (
            <p className="mt-3 text-xs text-slate-500">
              Бичлэгийг NVIDIA NeMo (Parakeet) сонсоод, оноог үг тус бүрийн харьцуулалтаар гаргана.
            </p>
          ) : null}
          {engine === "gemini" ? (
            <p className="mt-3 text-xs text-slate-500">
              Бичлэгийг Gemini сонсоод, оноог үг тус бүрийн харьцуулалтаар гаргана.
            </p>
          ) : null}
          {engine === "browser" && speech.interim ? <p className="mt-2 text-sm text-slate-400">Сонсогдож байна: {speech.interim}</p> : null}
          {liveError ? <p className="mt-3 text-sm text-amber-300">{liveError}</p> : null}
          {message ? <p className="mt-3 text-sm text-rose-300">{message}</p> : null}
        </motion.div>
      )}

      {result ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card space-y-5 p-6">
          <div className="flex flex-wrap items-center gap-5">
            <ScoreRing score={result.overall} />
            <div className="min-w-[180px] flex-1">
              <p className="text-sm text-slate-400">Ерөнхий дүн</p>
              <p className={`text-xl font-bold ${scoreColor(result.overall)}`}>{result.label}</p>
              <p className="mt-1 text-sm text-slate-400">Сонсогдсон: “{result.transcript || "—"}”</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Metric label="Нарийвчлал" value={result.accuracy} />
                <Metric label="Дуудлага" value={result.pronunciation} />
                <Metric label="Чөлөөт байдал" value={result.fluency} />
                <Metric label="Бүрэн байдал" value={result.completeness} />
              </div>
            </div>
          </div>

          {result.words.length ? (
            <div>
              <h3 className="text-sm font-semibold text-slate-300">Үг тус бүр</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {result.words.map((word, i) => {
                  const missing = word.status === "missing" || word.errorType === "Omission";
                  return (
                    <span
                      key={`${word.word}-${i}`}
                      className={`rounded-lg px-2 py-1 text-sm ${
                        missing
                          ? "bg-rose-500/15 text-rose-200 line-through"
                          : word.score >= 80
                            ? "bg-emerald-500/15 text-emerald-200"
                            : word.score >= 60
                              ? "bg-amber-500/15 text-amber-200"
                              : "bg-rose-500/15 text-rose-200"
                      }`}
                      title={word.heard ? `${word.word} → ${word.heard}` : word.word}
                    >
                      {word.word} <span className="opacity-60">{word.score}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}

          {result.phonemes.length ? (
            <div>
              <h3 className="text-sm font-semibold text-slate-300">Авиа (IPA)</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.phonemes.map((p, i) => (
                  <span
                    key={`${p.phoneme}-${i}`}
                    className={`rounded-md px-1.5 py-0.5 font-mono text-xs ${
                      p.score >= 80 ? "bg-emerald-500/15 text-emerald-200" : p.score >= 60 ? "bg-amber-500/15 text-amber-200" : "bg-rose-500/15 text-rose-200"
                    }`}
                  >
                    /{p.phoneme}/
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-xl bg-white/5 p-4">
            <h3 className="text-sm font-semibold text-slate-300">Зөвлөмж</h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-400">
              {result.feedback.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => speak(item?.text ?? "", 0.85, lang)} className="btn btn-ghost !px-4 !py-2 text-sm">
              🔊 Зөвийг сонсох
            </button>
            <button type="button" onClick={handleRecord} className="btn btn-primary !px-4 !py-2 text-sm" disabled={busy || listening}>
              🎙 Дахин хэлэх
            </button>
            <button type="button" onClick={goNext} className="btn btn-ghost !px-4 !py-2 text-sm">
              Дараах дасгал →
            </button>
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}
