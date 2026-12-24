"use client";

import { useState } from "react";
import { SOUND_PAIRS } from "@/lib/words";
import { analyze, type Analysis } from "@/lib/scoring";
import { speak, useSpeech } from "@/lib/useSpeech";
import { addAttempt } from "@/lib/storage";
import ScoreRing from "./ScoreRing";

export default function SoundChallenge({ onExit }: { onExit: () => void }) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Analysis | null>(null);

  const pair = SOUND_PAIRS[index];
  const target = `${pair.a.text} ${pair.b.text}`;

  const { supported, listening, interim, error, start, stop, setError } = useSpeech((outcome) => {
    if (!outcome.transcript) {
      setError("Юу ч сонсогдсонгүй. Хоёр үгийг дараалан, чанга хэлээрэй.");
      return;
    }
    const analysis = analyze(target, outcome.transcript, outcome.durationMs);
    setResult(analysis);
    addAttempt({ wordId: `${pair.a.id}-${pair.b.id}`, text: target, level: "sound", score: analysis.overall });
  });

  const next = () => {
    setResult(null);
    setError(null);
    setIndex((index + 1) % SOUND_PAIRS.length);
  };

  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <button className="btn btn-ghost !px-4 !py-2 text-sm" onClick={onExit}>
          ← Буцах
        </button>
        <p className="text-sm text-slate-400">
          Хос {index + 1} / {SOUND_PAIRS.length}
        </p>
      </div>

      <div className="card p-6 sm:p-8">
        <h2 className="text-center text-2xl font-bold">Sound Challenge</h2>
        <p className="mt-1 text-center text-sm text-slate-400">
          Хоёр төстэй үгийг ялгаж хэлээрэй. Эхлээд сонсоод, дараа нь хоёуланг нь дараалан хэлээрэй.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[pair.a, pair.b].map((w) => (
            <div key={w.id} className="soft p-5 text-center">
              <p className="text-3xl font-bold">{w.text}</p>
              <p className="mt-1 text-[#6ec1ff]">{w.ipa}</p>
              <p className="text-sm text-slate-400">{w.mn}</p>
              <p className="mt-2 text-xs italic text-slate-500">“{w.example}”</p>
              <button className="btn btn-ghost mt-3 !px-4 !py-2 text-sm" onClick={() => speak(w.text)}>
                🔊 Сонсох
              </button>
            </div>
          ))}
        </div>

        <p className="mt-5 text-center text-sm text-slate-300">💡 {pair.note}</p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {listening ? (
            <button className="btn btn-record pulse" onClick={stop}>
              ■ Зогсоох
            </button>
          ) : (
            <button className="btn btn-primary" onClick={start} disabled={!supported}>
              🎙 Хоёуланг нь хэлэх
            </button>
          )}
          <button className="btn btn-ghost" onClick={next} disabled={listening}>
            Дараагийн хос →
          </button>
        </div>

        {!supported ? (
          <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-center text-sm text-amber-200">
            Энэ хөтөч дуу танихыг дэмжихгүй байна. Chrome эсвэл Edge ашиглана уу.
          </p>
        ) : null}

        {listening ? (
          <p className="mt-4 text-center text-sm text-rose-300">
            🎙 Сонсож байна… {interim ? <span className="text-slate-300">“{interim}”</span> : "хоёр үгийг хэлээрэй"}
          </p>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-center text-sm text-rose-200">{error}</p>
        ) : null}
      </div>

      {result ? (
        <div className="card mt-5 p-6 float-in">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <ScoreRing score={result.overall} size={120} caption={result.label} />
            <div className="flex-1">
              <p className="text-sm text-slate-400">Илрүүлсэн: “{result.heard || "—"}”</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.words.map((w, i) => (
                  <span
                    key={`${w.word}-${i}`}
                    className={`chip border ${
                      w.status === "correct"
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {w.word}
                    {w.heard && w.heard !== w.word ? ` → ${w.heard}` : ""}
                  </span>
                ))}
              </div>
              <ul className="mt-3 space-y-2">
                {result.feedback.map((f) => (
                  <li key={f} className="soft p-3 text-sm text-slate-200">
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
