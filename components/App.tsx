"use client";

import { useEffect, useMemo, useState } from "react";
import Practice from "./Practice";
import SoundChallenge from "./SoundChallenge";
import ProgressView from "./ProgressView";
import { CATEGORIES, LEVELS, WORDS, dailyWords, wordsFor, wordsByLevel } from "@/lib/words";
import type { Category, Level, Word } from "@/lib/types";
import { loadLevel, loadProgress, saveLevel, type ProgressData } from "@/lib/storage";

type Screen = "home" | "practice" | "sound" | "daily" | "progress" | "vocabulary";

const NAV: { id: Screen; label: string }[] = [
  { id: "practice", label: "Дасгал" },
  { id: "daily", label: "Өдрийн сорилт" },
  { id: "sound", label: "Sound Challenge" },
  { id: "vocabulary", label: "Үгийн сан" },
  { id: "progress", label: "Ахиц" },
];

function parseCustom(text: string): Word[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [word, meaning, example] = line.split("|").map((part) => part.trim());
      return {
        id: `custom-${i}-${word.trim().toLowerCase()}`,
        text: word.trim(),
        ipa: "",
        mn: (meaning ?? "").trim(),
        example: (example ?? "").trim(),
        level: "beginner" as const,
        category: "daily" as const,
      };
    })
    .filter((w) => /^[a-zA-Z' -]+$/.test(w.text) && w.text.length > 0);
}

function levelName(level: Level): string {
  return LEVELS.find((l) => l.id === level)?.name ?? "Beginner";
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [level, setLevel] = useState<Level>("beginner");
  const [category, setCategory] = useState<Category>("daily");
  const [customText, setCustomText] = useState("");
  const [progress, setProgress] = useState<ProgressData>({ attempts: [], xp: 0 });

  useEffect(() => {
    setLevel(loadLevel());
    setProgress(loadProgress());
  }, []);

  useEffect(() => {
    setProgress(loadProgress());
  }, [screen]);

  const customWords = useMemo(() => parseCustom(customText), [customText]);

  const practiceWords = useMemo<Word[]>(() => {
    if (level === "custom") return customWords;
    return wordsFor(level, category);
  }, [level, category, customWords]);

  const todayList = useMemo(() => dailyWords(level, 10), [level]);

  const categoryName = CATEGORIES.find((c) => c.id === category)?.name ?? "";

  const chooseLevel = (next: Level) => {
    setLevel(next);
    saveLevel(next);
  };

  const startPractice = () => {
    if (!practiceWords.length) return;
    saveLevel(level);
    setScreen("practice");
  };

  const vocabulary = level === "custom" ? customWords : wordsByLevel(level);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#060d1a]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <button className="flex items-center gap-2" onClick={() => setScreen("home")}>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#3d7dff] to-[#6ec1ff] text-lg font-black text-[#04101f]">
              D
            </span>
            <span className="text-lg font-bold tracking-tight">Duudlga</span>
          </button>
          <nav className="flex flex-wrap items-center gap-1">
            {NAV.map((item) => (
              <button
                key={item.id}
                onClick={() => setScreen(item.id)}
                className={`rounded-lg px-3 py-2 text-sm transition ${
                  screen === item.id ? "bg-white/10 font-semibold text-white" : "text-slate-300 hover:bg-white/5"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="hidden items-center gap-3 text-sm sm:flex">
            <span className="chip bg-white/5 text-slate-300">{levelName(level)}</span>
            <span className="chip bg-emerald-500/15 text-emerald-300">{progress.xp} XP</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {screen === "home" ? (
          <div className="space-y-10">
            <section className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <span className="chip bg-[#6ec1ff]/15 text-[#9bd4ff]">Англи дуудлагын дасгал · AI үнэлгээ</span>
                <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">
                  Дуудлагаа шалгаж,
                  <br />
                  <span className="bg-gradient-to-r from-[#6ec1ff] to-[#7c8cff] bg-clip-text text-transparent">
                    итгэлтэй ярь
                  </span>
                </h1>
                <p className="mt-4 max-w-xl text-slate-300">
                  Түвшнээ сонгоод үгсээ микрофоноор уншаарай. Систем таны дуудлагыг шинжилж оноо, алдсан
                  авиа, зөв дуудах зөвлөмжийг харуулна.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button className="btn btn-primary" onClick={startPractice} disabled={!practiceWords.length}>
                    Дасгал эхлэх →
                  </button>
                  <button className="btn btn-ghost" onClick={() => setScreen("daily")}>
                    Өдрийн 10 үг
                  </button>
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  Микрофон ашиглахын тулд Chrome эсвэл Edge ашиглана уу. Дарагдсан зөвшөөрлийг браузер асууна.
                </p>
              </div>

              <div className="card p-6">
                <p className="text-xs uppercase tracking-widest text-slate-400">Миний ахиц</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="soft p-4">
                    <p className="text-xs text-slate-400">Нийт оролдлого</p>
                    <p className="text-2xl font-bold text-[#6ec1ff]">{progress.attempts.length}</p>
                  </div>
                  <div className="soft p-4">
                    <p className="text-xs text-slate-400">XP</p>
                    <p className="text-2xl font-bold text-emerald-300">{progress.xp}</p>
                  </div>
                </div>
                <div className="soft mt-3 p-4">
                  <p className="text-xs text-slate-400">Сонгосон түвшин</p>
                  <p className="mt-1 text-lg font-semibold">
                    {levelName(level)} <span className="text-sm text-slate-400">· {categoryName}</span>
                  </p>
                </div>
                <button className="btn btn-ghost mt-4 w-full" onClick={() => setScreen("progress")}>
                  Бүх статистик
                </button>
              </div>
            </section>

            <section>
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Түвшин сонгох</h2>
                  <p className="text-sm text-slate-400">Өөрийн түвшинд тохирох үгсийг авна.</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {LEVELS.map((item) => {
                  const active = level === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => chooseLevel(item.id)}
                      className={`card p-5 text-left transition hover:-translate-y-0.5 ${
                        active ? "!border-[#6ec1ff]/70 ring-1 ring-[#6ec1ff]/40" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold">{item.name}</span>
                        <span className="chip bg-white/5 text-slate-300">{item.cefr}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
                      {active ? <p className="mt-3 text-xs font-semibold text-[#6ec1ff]">✓ Сонгогдсон</p> : null}
                    </button>
                  );
                })}
              </div>

              {level === "custom" ? (
                <div className="card mt-3 p-5">
                  <p className="text-sm font-semibold">Өөрийн үгс</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Нэг мөрөнд нэг үг. Формат: <code>уг | утга | өгүүлбэр</code>. Жишээ: <code>journey | аялал | We enjoy the journey.</code>
                  </p>
                  <textarea
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    rows={6}
                    placeholder={"journey | аялал | We enjoy the journey.\nimprove | сайжруулах | I want to improve my English."}
                    className="mt-3 w-full rounded-xl border border-white/10 bg-[#081426] p-3 text-sm outline-none focus:border-[#6ec1ff]/60"
                  />
                  <p className="mt-2 text-xs text-slate-500">{customWords.length} үг бэлэн</p>
                </div>
              ) : null}
            </section>

            <section>
              <h2 className="text-2xl font-bold">Ангилал</h2>
              <p className="text-sm text-slate-400">Аль төрлийн үгээр дасгал хийхээ сонгоно уу.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {CATEGORIES.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setCategory(item.id)}
                    className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                      category === item.id
                        ? "border-[#6ec1ff]/70 bg-[#6ec1ff]/10 text-white"
                        : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <span className="font-semibold">{item.name}</span>
                    <span className="ml-2 text-xs text-slate-400">{item.desc}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <button className="btn btn-primary" onClick={startPractice} disabled={!practiceWords.length}>
                  {levelName(level)} · {level === "custom" ? "Өөрийн үгс" : categoryName} эхлэх
                </button>
                {!practiceWords.length ? (
                  <p className="mt-2 text-sm text-amber-300">Энэ хослолд үг байхгүй байна. Өөр ангилал сонгоно уу.</p>
                ) : null}
              </div>
            </section>

            <section className="grid gap-3 md:grid-cols-3">
              <div className="card p-5">
                <p className="text-2xl">🎯</p>
                <h3 className="mt-2 font-bold">Sound Challenge</h3>
                <p className="mt-1 text-sm text-slate-400">ship / sheep, three / tree зэрэг төстэй үгсийг ялгаж хэлээрэй.</p>
                <button className="btn btn-ghost mt-3 !px-4 !py-2 text-sm" onClick={() => setScreen("sound")}>
                  Нээх
                </button>
              </div>
              <div className="card p-5">
                <p className="text-2xl">🔥</p>
                <h3 className="mt-2 font-bold">Daily Challenge</h3>
                <p className="mt-1 text-sm text-slate-400">Өдөр бүр 10 үг. 70-аас дээш оноо авбал тооцогдоно.</p>
                <button className="btn btn-ghost mt-3 !px-4 !py-2 text-sm" onClick={() => setScreen("daily")}>
                  Эхлэх
                </button>
              </div>
              <div className="card p-5 opacity-70">
                <p className="text-2xl">🤖</p>
                <h3 className="mt-2 font-bold">AI Speaking Partner</h3>
                <p className="mt-1 text-sm text-slate-400">Чамтай англиар ярилцаж, дараа нь алдааг тайлбарлана.</p>
                <p className="mt-3 text-xs uppercase tracking-widest text-slate-500">Тун удахгүй</p>
              </div>
            </section>
          </div>
        ) : null}

        {screen === "practice" ? (
          <Practice
            key={`practice-${level}-${category}-${customWords.length}`}
            words={practiceWords}
            title={`${levelName(level)} · ${level === "custom" ? "Өөрийн үгс" : categoryName}`}
            categoryLabel={CATEGORIES.find((c) => c.id === category)?.desc}
            onExit={() => setScreen("home")}
          />
        ) : null}

        {screen === "daily" ? (
          <Practice
            key={`daily-${level}-${todayList.length}`}
            words={todayList}
            title={`Өдрийн сорилт · ${levelName(level)}`}
            mode="daily"
            onExit={() => setScreen("home")}
          />
        ) : null}

        {screen === "sound" ? <SoundChallenge onExit={() => setScreen("home")} /> : null}

        {screen === "progress" ? <ProgressView data={progress} /> : null}

        {screen === "vocabulary" ? (
          <section className="mx-auto max-w-4xl">
            <h2 className="text-2xl font-bold">Үгийн сан · {levelName(level)}</h2>
            <p className="mt-1 text-sm text-slate-400">Сонгосон түвшний бүх үг болон таны хамгийн сайн оноо.</p>
            <div className="card mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-white/5 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Үг</th>
                    <th className="px-4 py-3">Дуудлага</th>
                    <th className="px-4 py-3">Утга</th>
                    <th className="px-4 py-3">Жишээ өгүүлбэр</th>
                    <th className="px-4 py-3 text-right">Хамгийн сайн</th>
                  </tr>
                </thead>
                <tbody>
                  {vocabulary.map((w) => {
                    const best = progress.attempts
                      .filter((a) => a.wordId === w.id)
                      .reduce((max, a) => Math.max(max, a.score), 0);
                    return (
                      <tr key={w.id} className="border-t border-white/5">
                        <td className="px-4 py-3 font-semibold">{w.text}</td>
                        <td className="px-4 py-3 text-[#6ec1ff]">{w.ipa || "—"}</td>
                        <td className="px-4 py-3 text-slate-400">{w.mn || "—"}</td>
                        <td className="max-w-xs px-4 py-3 text-slate-300">{w.example || "—"}</td>
                        <td className="px-4 py-3 text-right">
                          {best ? (
                            <span className={best >= 70 ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>
                              {best}
                            </span>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!vocabulary.length ? (
                <p className="p-6 text-center text-sm text-slate-400">
                  custom түвшинд үг нэмээгүй байна. Нүүр хуудаснаас үгсээ оруулна уу.
                </p>
              ) : null}
            </div>
            <p className="mt-3 text-xs text-slate-500">Нийт {WORDS.length} бэлэн үг баазтай.</p>
          </section>
        ) : null}
      </main>

      <footer className="mt-10 border-t border-white/5 py-6 text-center text-xs text-slate-500">
        Duudlga · Дуудлагын дасгал. Оноо нь хөтчийн дуу таних системд суурилсан ойролцоо үнэлгээ.
      </footer>
    </div>
  );
}
