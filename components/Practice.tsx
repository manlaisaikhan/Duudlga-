"use client";

import { useState } from "react";
import type { Word } from "@/lib/types";
import { analyze, type Analysis } from "@/lib/scoring";
import { speak, useSpeech } from "@/lib/useSpeech";
import { addAttempt } from "@/lib/storage";
import ScoreRing from "./ScoreRing";

type Props = {
  words: Word[];
  title: string;
  subtitle?: string;
  mode?: "practice" | "daily";
  categoryLabel?: string;
  onExit: () => void;
};

const STATUS_STYLE: Record<string, string> = {
  correct: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  close: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  wrong: "bg-rose-500/15 text-rose-300 border-rose-500/40",
  missing: "bg-slate-500/15 text-slate-300 border-slate-500/40",
};

function MetricBar({ name, value, hint }: { name: string; value: number; hint: string }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="text-slate-300">{name}</span>
        <span className="font-semibold text-slate-100">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#3d7dff] to-[#6ec1ff] transition-all"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export default function Practice({ words, title, subtitle, mode = "practice", categoryLabel, onExit }: Props) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Analysis | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const current: Word | undefined = words[index];

  const { supported, listening, interim, error, start, stop, setError } = useSpeech((outcome) => {
    if (!current) return;
    if (!outcome.transcript) {
      setResult(null);
      setError("Юу ч сонсогдсонгүй. Дахин чанга хэлээрэй.");
      return;
    }
    const analysis = analyze(current.text, outcome.transcript, outcome.durationMs);
    setResult(analysis);
    setScores((prev) => [...prev, analysis.overall]);
    addAttempt({ wordId: current.id, text: current.text, level: current.level, score: analysis.overall });
  });

  if (!words.length) {
    return (
      <section className="card mx-auto max-w-2xl p-8 text-center">
        <p className="text-slate-300">Энэ хэсэгт үг байхгүй байна. Өөр түвшин эсвэл ангилал сонгоно уу.</p>
        <button className="btn btn-ghost mt-5" onClick={onExit}>
          Буцах
        </button>
      </section>
    );
  }

  if (finished) {
    const passed = scores.filter((s) => s >= 70).length;
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    return (
      <section className="card mx-auto max-w-2xl p-8 text-center float-in">
        <p className="text-sm uppercase tracking-widest text-slate-400">{title} дууслаа</p>
        <h2 className="mt-2 text-3xl font-bold">Өнөөдрийн дүн</h2>
        <div className="mt-6 flex justify-center">
          <ScoreRing score={avg} caption="Дундаж оноо" />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 text-left">
          <div className="soft p-4">
            <p className="text-xs text-slate-400">Зөв дуудсан</p>
            <p className="text-2xl font-bold text-emerald-300">
              {passed}/{words.length}
            </p>
          </div>
          <div className="soft p-4">
            <p className="text-xs text-slate-400">Авсан XP</p>
            <p className="text-2xl font-bold text-[#6ec1ff]">{Math.round(avg / 10) * words.length}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button className="btn btn-primary" onClick={onExit}>
            Үндсэн хуудас
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              setIndex(0);
              setScores([]);
              setResult(null);
              setFinished(false);
            }}
          >
            Дахин эхлэх
          </button>
        </div>
      </section>
    );
  }

  if (!current) return null;

  const next = () => {
    setResult(null);
    setError(null);
    if (mode === "daily" && index + 1 >= words.length) {
      setFinished(true);
      return;
    }
    setIndex((index + 1) % words.length);
  };

  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button className="btn btn-ghost !px-4 !py-2 text-sm" onClick={onExit}>
          ← Буцах
        </button>
        <div className="text-right">
          <p className="text-sm font-semibold">
            {title}
            {categoryLabel ? <span className="ml-2 text-slate-400">· {categoryLabel}</span> : null}
          </p>
          <p className="text-xs text-slate-400">
            {mode === "daily" ? "Өдрийн сорилт" : "Дасгал"} {index + 1} / {words.length}
          </p>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#3d7dff] to-[#6ec1ff] transition-all"
          style={{ width: `${((index + (result ? 1 : 0)) / words.length) * 100}%` }}
        />
      </div>

      <div className="card mt-5 p-6 sm:p-8">
        <div className="text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-400">
            Үг {index + 1} / {words.length}
          </p>
          <h2 className="word mt-3 break-words">{current.text}</h2>
          <p className="mt-2 text-lg text-[#6ec1ff]">{current.ipa}</p>
          <p className="mt-1 text-slate-300">{current.mn}</p>
          {current.example ? <p className="mt-3 text-sm italic text-slate-500">“{current.example}”</p> : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button className="btn btn-ghost" onClick={() => speak(current.text)}>
            🔊 Сонсох
          </button>
          {listening ? (
            <button className="btn btn-record pulse" onClick={stop}>
              ■ Зогсоох
            </button>
          ) : (
            <button className="btn btn-primary" onClick={start} disabled={!supported}>
              🎙 Бичлэг эхлүүлэх
            </button>
          )}
          <button className="btn btn-ghost" onClick={next} disabled={listening}>
            Дараагийн үг →
          </button>
        </div>

        {!supported ? (
          <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-center text-sm text-amber-200">
            Энэ хөтөч дуу танихыг дэмжихгүй байна. Chrome эсвэл Edge ашиглана уу.
          </p>
        ) : null}

        {listening ? (
          <p className="mt-4 text-center text-sm text-rose-300">
            🎙 Сонсож байна… {interim ? <span className="text-slate-300">“{interim}”</span> : "үгээ чанга хэлээрэй"}
          </p>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-center text-sm text-rose-200">{error}</p>
        ) : null}

        {current.tip ? (
          <p className="mt-4 text-center text-xs text-slate-500">💡 {current.tip}</p>
        ) : null}
      </div>

      {result ? (
        <div className="card mt-5 p-6 sm:p-8 float-in">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ScoreRing score={result.overall} caption={result.label} />
            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <MetricBar name="Нарийвчлал" value={result.accuracy} hint="Үг зөв танигдсан байдал" />
              <MetricBar name="Бүрэн байдал" value={result.completeness} hint="Бүх үг хэлэгдсэн байдал" />
              <MetricBar name="Дуудлага" value={result.pronunciation} hint="Үсгийн ойролцоо байдал" />
              <MetricBar name="Чөлөөтэй байдал" value={result.fluency} hint="Хэлэх хурд, саатал" />
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xs uppercase tracking-widest text-slate-400">Илрүүлсэн</p>
            <p className="mt-1 text-slate-200">“{result.heard || "—"}”</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {result.words.map((w, i) => (
                <span key={`${w.word}-${i}`} className={`chip border ${STATUS_STYLE[w.status]}`}>
                  {w.word}
                  {w.heard && w.heard !== w.word ? ` → ${w.heard}` : ""}
                  <span className="ml-1 opacity-60">{w.score}</span>
                </span>
              ))}
            </div>
          </div>

          {result.feedback.length ? (
            <ul className="mt-5 space-y-2">
              {result.feedback.map((f) => (
                <li key={f} className="soft p-3 text-sm text-slate-200">
                  {f}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={start}>
              🎙 Дахин хэлэх
            </button>
            <button className="btn btn-ghost" onClick={next}>
              Дараагийн үг →
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
