"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { speak, useSpeech, type SpeechOutcome } from "@/lib/useSpeech";
import { useRecorder } from "@/lib/useRecorder";
import { speechLang, type Language } from "@/lib/languages";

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

const WORD_EXAMPLES = ["Beautiful", "Comfortable", "Entrepreneur", "Opportunity"];
const SENTENCE_EXAMPLES = [
  "I want to improve my English speaking skills.",
  "Could you tell me how to get to the station?",
  "Practice makes perfect, so don't give up.",
];

type BankItem = { text: string; translation: string };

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
    <div className="relative grid h-32 w-32 shrink-0 place-items-center">
      <svg viewBox="0 0 110 110" className="h-32 w-32 -rotate-90">
        <circle cx="55" cy="55" r={radius} fill="none" stroke="rgba(130,150,190,0.2)" strokeWidth="9" />
        <circle
          cx="55"
          cy="55"
          r={radius}
          fill="none"
          stroke="url(#pronRing)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
        <defs>
          <linearGradient id="pronRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c8cff" />
            <stop offset="100%" stopColor="#6ec1ff" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className={`text-3xl font-black ${scoreColor(score)}`}>{score}</p>
        <p className="text-[10px] uppercase tracking-widest text-[var(--ink-subtle)]">/ 100</p>
      </div>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div title={hint}>
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--ink-muted)]">{label}</span>
        <span className={`font-semibold ${scoreColor(value)}`}>{value}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#7c8cff] to-[#6ec1ff]"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

export default function PronunciationChecker({
  initialText = "",
  initialMode = "word",
  language = "ENGLISH",
  bank,
}: {
  initialText?: string;
  initialMode?: "word" | "sentence";
  language?: Language;
  bank?: { words: BankItem[]; sentences: BankItem[] };
}) {
  const lang = speechLang(language);
  const [mode, setMode] = useState<"word" | "sentence">(initialMode);
  const [text, setText] = useState(initialText);
  const [engine, setEngine] = useState<"azure" | "gemini" | "nemo" | "browser" | null>(null);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(true);
  const [pickerQuery, setPickerQuery] = useState("");
  const autoStopRef = useRef<(blob: Blob) => void>(() => undefined);
  const recorder = useRecorder((blob) => autoStopRef.current(blob));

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

  const cleanText = useCallback(() => {
    const value = text.trim().replace(/\s+/g, " ");
    if (!value) {
      setMessage(mode === "word" ? "Шалгах үгээ бичнэ үү." : "Шалгах өгүүлбэрээ бичнэ үү.");
      return null;
    }
    if (value.length > 300) {
      setMessage("Текст хэт урт байна. 300 тэмдэгтээс богино байх ёстой.");
      return null;
    }
    if (mode === "word" && /\s/.test(value)) {
      setMessage("Нэг үгэн дээр шалгах бол зайгүй нэг үг бичнэ үү. Өгүүлбэр бол Өгүүлбэр горим руу шилжинэ үү.");
      return null;
    }
    return value;
  }, [text, mode]);

  const submitTranscript = useCallback(
    async (outcome: SpeechOutcome) => {
      const target = cleanText();
      if (!target) return;
      setBusy(true);
      setMessage(null);
      try {
        const response = await fetch("/api/pronounce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: target,
            transcript: outcome.transcript,
            durationMs: outcome.durationMs,
            kind: mode,
            id: null,
          }),
        });
        const data = (await response.json()) as { result?: ScoreResult; error?: string };
        if (!response.ok || !data.result) throw new Error(data.error ?? "Оноо гаргаж чадсангүй.");
        setResult(data.result);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Алдаа гарлаа.");
      } finally {
        setBusy(false);
      }
    },
    [cleanText, mode],
  );

  const speech = useSpeech(submitTranscript, lang);

  const submitAudio = useCallback(
    async (blob: Blob) => {
      const target = cleanText();
      if (!target) return;
      setBusy(true);
      setMessage(null);
      try {
        const form = new FormData();
        form.append("audio", blob, "recording.wav");
        form.append("text", target);
        form.append("kind", mode);
        const response = await fetch("/api/pronounce", { method: "POST", body: form });
        const data = (await response.json()) as { result?: ScoreResult; error?: string };
        if (!response.ok || !data.result) throw new Error(data.error ?? "Оноо гаргаж чадсангүй.");
        setResult(data.result);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Алдаа гарлаа.");
      } finally {
        setBusy(false);
      }
    },
    [cleanText, mode],
  );

  // Бичлэг 30 сек хүрч автоматаар зогсоход мөн илгээнэ.
  autoStopRef.current = (blob) => {
    void submitAudio(blob);
  };

  const bankList = mode === "word" ? (bank?.words ?? []) : (bank?.sentences ?? []);
  const filteredBank = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return bankList;
    return bankList.filter(
      (item) => item.text.toLowerCase().includes(q) || item.translation.toLowerCase().includes(q),
    );
  }, [bankList, pickerQuery]);

  const changeMode = (next: "word" | "sentence") => {
    if (next === mode) return;
    setMode(next);
    setResult(null);
    setMessage(null);
    setPickerQuery("");
    setText((prev) => (next === "word" && /\s/.test(prev.trim()) ? "" : prev));
  };

  const handleRecord = async () => {
    if (busy) return;
    if (!cleanText()) return;
    if (!result) setMessage(null);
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
      setResult(null);
      await recorder.start();
    }
  };

  const listening = engine === "browser" ? speech.listening : recorder.recording;
  const liveError = engine === "browser" ? speech.error : recorder.error;
  const wrongWords = result?.words.filter((w) => w.score < 70) ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">🎯 Custom Pronunciation Checker</span>
        <h1 className="text-3xl font-black sm:text-4xl">Өөрийн үг, өгүүлбэрээ шалга</h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Шалгуулах үг эсвэл өгүүлбэрээ өөрөө бич. Зөв дуудлагыг сонсоод, микрофоноор давтаж, AI үнэлгээ ав.
        </p>
      </header>

      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => changeMode("word")}
              className={`chip border px-3 py-1.5 transition ${
                mode === "word"
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--ink)]"
                  : "border-[var(--line)] bg-white/5 text-[var(--ink-muted)]"
              }`}
            >
              🔤 Нэг үг
            </button>
            <button
              type="button"
              onClick={() => changeMode("sentence")}
              className={`chip border px-3 py-1.5 transition ${
                mode === "sentence"
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--ink)]"
                  : "border-[var(--line)] bg-white/5 text-[var(--ink-muted)]"
              }`}
            >
              📝 Өгүүлбэр
            </button>
          </div>
          <span
            className={`chip ${
              engine && engine !== "browser" ? "bg-emerald-500/15 text-emerald-300" : "bg-white/5 text-[var(--ink-muted)]"
            }`}
          >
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
        </div>

        <div>
          {mode === "word" ? (
            <input
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setResult(null);
                setMessage(null);
              }}
              placeholder="Жишээ: Entrepreneur"
              className="input-field w-full text-lg font-semibold"
              autoComplete="off"
              spellCheck={false}
            />
          ) : (
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setResult(null);
                setMessage(null);
              }}
              rows={3}
              placeholder="Жишээ: I want to improve my English speaking skills."
              className="input-field w-full resize-none text-base leading-relaxed"
            />
          )}
        </div>

        {bankList.length ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className="chip border border-[var(--line)] bg-white/5 text-[var(--ink-muted)] transition hover:border-[var(--accent)]/50"
              >
                📋 {mode === "word" ? "Үгнээс сонгох" : "Өгүүлбэрээс сонгох"} ({bankList.length}) {pickerOpen ? "▲" : "▼"}
              </button>
              {pickerOpen ? (
                <input
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Хайх: үг эсвэл монгол орчуулга"
                  className="input-field min-w-[180px] flex-1 !py-2 text-sm"
                />
              ) : null}
            </div>
            {pickerOpen ? (
              <div className="grid max-h-48 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredBank.map((item) => (
                  <button
                    key={item.text}
                    type="button"
                    onClick={() => {
                      setText(item.text);
                      setResult(null);
                      setMessage(null);
                    }}
                    className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                      text === item.text
                        ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--ink)]"
                        : "border-[var(--line)] bg-white/5 text-[var(--ink)] hover:border-[var(--accent)]/50"
                    }`}
                  >
                    <span className="block font-semibold">{item.text}</span>
                    <span className="block truncate text-xs text-[var(--ink-subtle)]">{item.translation}</span>
                  </button>
                ))}
                {!filteredBank.length ? (
                  <p className="text-xs text-[var(--ink-subtle)]">Хайлтад тохирох зүйл олдсонгүй.</p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[var(--ink-subtle)]">Жишээ:</span>
          {(mode === "word" ? WORD_EXAMPLES : SENTENCE_EXAMPLES).map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setText(example);
                setResult(null);
                setMessage(null);
              }}
              className="chip border border-[var(--line)] bg-white/5 text-[var(--ink-muted)] transition hover:border-[var(--accent)]/50"
            >
              {example}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const target = cleanText();
              if (target) speak(target, mode === "word" ? 0.8 : 0.85, lang);
            }}
            className="btn btn-ghost !px-4 !py-2.5 text-sm"
          >
            🔊 Зөв дуудлагыг сонсох
          </button>
          <button
            type="button"
            onClick={handleRecord}
            disabled={busy || (engine === "browser" && !speech.supported)}
            className={`btn ${listening ? "btn-record pulse" : "btn-primary"} !px-5 !py-2.5`}
          >
            {listening ? "⏹ Зогсоох" : busy ? "Шинжилж байна…" : "🎙 Хэлж эхлэх"}
          </button>
          <span className="ml-auto text-xs text-[var(--ink-subtle)]">Оноо таны бүртгэлд автоматаар хадгалагдана.</span>
        </div>

        {engine === "browser" ? (
          <p className="text-xs text-[var(--ink-subtle)]">
            AI үнэлгээ тохируулаагүй тул оноог хөтчийн яриа таних системээр гаргаж байна. Chrome эсвэл Edge ашиглана уу.
          </p>
        ) : engine === "nemo" ? (
          <p className="text-xs text-[var(--ink-subtle)]">
            Бичлэгийг NVIDIA NeMo (Parakeet) сонсоод, оноог үг тус бүрийн харьцуулалтаар гаргана.
          </p>
        ) : engine === "gemini" ? (
          <p className="text-xs text-[var(--ink-subtle)]">
            Бичлэгийг Gemini сонсоод, оноог үг тус бүрийн харьцуулалтаар гаргана.
          </p>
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
        {message ? <p className="text-sm text-rose-300">{message}</p> : null}
      </div>

      {result ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-5">
            <ScoreRing score={result.overall} />
            <div className="min-w-[190px] flex-1 space-y-3">
              <div>
                <p className="text-sm text-[var(--ink-muted)]">Ерөнхий дүн</p>
                <p className={`text-xl font-bold ${scoreColor(result.overall)}`}>{result.label}</p>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">Сонсогдсон: “{result.transcript || "—"}”</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Metric label="Нарийвчлал" value={result.accuracy} hint="Үгийг зөв таньсан байдал" />
                <Metric label="Дуудлага" value={result.pronunciation} hint="Авианы ойролцоо байдал" />
                <Metric label="Хэмнэл / чөлөөт байдал" value={result.fluency} hint="Ярих хурд, жигд байдал" />
                <Metric label="Бүрэн байдал" value={result.completeness} hint="Бүх үгийг хэлсэн эсэх" />
              </div>
            </div>
          </div>

          {result.words.length ? (
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink)]">Үг тус бүрийн үнэлгээ</h3>
              <p className="mt-1 text-xs text-[var(--ink-subtle)]">Үг дээр дараад зөв дуудлагыг сонсоно уу.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {result.words.map((word, i) => {
                  const missing = word.status === "missing" || word.errorType === "Omission";
                  return (
                    <button
                      key={`${word.word}-${i}`}
                      type="button"
                      onClick={() => speak(word.word, 0.75, lang)}
                      title={word.heard ? `Сонсогдсон: ${word.heard} · Дахин сонсох` : "Дахин сонсох"}
                      className={`rounded-lg px-2.5 py-1.5 text-sm transition hover:brightness-125 ${
                        missing
                          ? "bg-rose-500/15 text-rose-200 line-through"
                          : word.score >= 80
                            ? "bg-emerald-500/15 text-emerald-200"
                            : word.score >= 60
                              ? "bg-amber-500/15 text-amber-200"
                              : "bg-rose-500/15 text-rose-200"
                      }`}
                    >
                      {word.word} <span className="opacity-70">{word.score}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {wrongWords.length ? (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
              <h3 className="text-sm font-semibold text-amber-200">Анхаарах үгс</h3>
              <ul className="mt-2 space-y-2 text-sm text-amber-100">
                {wrongWords.map((word, i) => (
                  <li key={`${word.word}-w-${i}`} className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{word.word}</span>
                    <span className="opacity-80">({word.score})</span>
                    {word.heard ? <span className="text-xs text-amber-200/80">сонсогдсон: “{word.heard}”</span> : null}
                    <button
                      type="button"
                      onClick={() => speak(word.word, 0.7, lang)}
                      className="text-xs font-semibold text-amber-200 underline-offset-2 hover:underline"
                    >
                      🔊 Зөвийг сонсох
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {result.phonemes.length ? (
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink)]">Авиа (IPA)</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.phonemes.map((p, i) => (
                  <span
                    key={`${p.phoneme}-${i}`}
                    className={`rounded-md px-1.5 py-0.5 font-mono text-xs ${
                      p.score >= 80
                        ? "bg-emerald-500/15 text-emerald-200"
                        : p.score >= 60
                          ? "bg-amber-500/15 text-amber-200"
                          : "bg-rose-500/15 text-rose-200"
                    }`}
                  >
                    /{p.phoneme}/ {p.score}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="soft p-4">
            <h3 className="text-sm font-semibold">Зөвлөмж</h3>
            <ul className="mt-2 space-y-1 text-sm text-[var(--ink-muted)]">
              {result.feedback.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-[var(--ink-subtle)]">
              Хэмнэл, хүчийг «Хэмнэл / чөлөөт байдал» үзүүлэлтээр үнэлнэ. Аялга (intonation)-ыг тоогоор биш, зөвлөмжөөр
              тайлбарлана.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => speak(cleanText() ?? text, mode === "word" ? 0.8 : 0.85, lang)} className="btn btn-ghost !px-4 !py-2 text-sm">
              🔊 Зөвийг дахин сонсох
            </button>
            <button type="button" onClick={handleRecord} className="btn btn-primary !px-4 !py-2 text-sm" disabled={busy || listening}>
              🎙 Дахин хэлж оноогоо ахиулах
            </button>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setMessage(null);
                setText("");
              }}
              className="btn btn-ghost !px-4 !py-2 text-sm"
            >
              Шинэ текст
            </button>
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}
