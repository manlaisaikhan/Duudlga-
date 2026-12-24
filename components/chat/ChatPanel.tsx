"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { speak, stopSpeaking, useSpeech, type SpeechOutcome } from "@/lib/useSpeech";
import { useRecorder } from "@/lib/useRecorder";
import { languageInfo, speechLang, type Language } from "@/lib/languages";
import { CHAT_MODES, chatModeInfo, type ChatMode, type ChatReport } from "@/lib/chat-modes";
import { addPersonalWord } from "@/app/(app)/vocabulary/actions";
import type { ChatMessage } from "@/lib/conversations";

type UiMessage = ChatMessage & { newWords?: { word: string; translation: string }[] };

type Props = {
  conversationId: string | null;
  mode: string;
  topic: string | null;
  level: string;
  initialMessages: ChatMessage[];
  initialReport: ChatReport | null;
  geminiConfigured: boolean;
  language?: Language;
};

function ReportPanel({
  report,
  onSaveWord,
  savedWords,
  savingWord,
}: {
  report: ChatReport;
  onSaveWord: (word: string, translation: string) => void;
  savedWords: Record<string, string>;
  savingWord: string | null;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-[#3d7dff] to-[#6ec1ff] text-3xl font-black text-[#04101f]">
          {report.overall}
        </div>
        <div className="min-w-[200px] flex-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">Ярианы тайлан</p>
          <p className="mt-1 text-sm leading-relaxed">{report.summaryMn}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {report.strengths.length ? (
          <div className="soft p-3">
            <p className="text-xs font-semibold text-emerald-300">✅ Давуу тал</p>
            <ul className="mt-1.5 space-y-1 text-sm text-[var(--ink-muted)]">
              {report.strengths.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {report.improvements.length ? (
          <div className="soft p-3">
            <p className="text-xs font-semibold text-amber-300">🎯 Сайжруулах зүйл</p>
            <ul className="mt-1.5 space-y-1 text-sm text-[var(--ink-muted)]">
              {report.improvements.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {report.corrections.length ? (
        <div>
          <p className="text-sm font-semibold">Алдааны засвар</p>
          <ul className="mt-2 space-y-2">
            {report.corrections.map((item, i) => (
              <li key={i} className="soft p-3 text-sm">
                <p className="text-rose-300 line-through decoration-rose-400/50">{item.original || "—"}</p>
                <p className="mt-1 text-emerald-300">{item.corrected}</p>
                {item.explanationMn ? <p className="mt-1 text-xs text-[var(--ink-subtle)]">{item.explanationMn}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {report.newWords.length ? (
        <div>
          <p className="text-sm font-semibold">Шинэ үгс</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {report.newWords.map((item) => (
              <span key={item.word} className="chip gap-2 border border-[var(--line)] bg-white/5 text-sm">
                <span className="font-semibold">{item.word}</span>
                <span className="text-[var(--ink-subtle)]">{item.translation}</span>
                <button
                  type="button"
                  onClick={() => onSaveWord(item.word, item.translation)}
                  disabled={savingWord === item.word || Boolean(savedWords[item.word])}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline disabled:opacity-60"
                >
                  {savedWords[item.word] ? "✓ Хадгалсан" : "+ Үгсэнд"}
                </button>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {report.nextSteps.length ? (
        <div className="soft p-3">
          <p className="text-xs font-semibold text-[var(--accent)]">Дараагийн алхам</p>
          <ul className="mt-1.5 space-y-1 text-sm text-[var(--ink-muted)]">
            {report.nextSteps.map((item, i) => (
              <li key={i}>• {item}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </motion.div>
  );
}

export default function ChatPanel({
  conversationId,
  mode: initialMode,
  topic,
  level,
  initialMessages,
  initialReport,
  geminiConfigured,
  language = "ENGLISH",
}: Props) {
  const lang = languageInfo(language);
  const langCode = speechLang(language);
  const [messages, setMessages] = useState<UiMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(conversationId);
  const [mode, setMode] = useState<ChatMode>(chatModeInfo(initialMode).id);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<string | null>(null);
  const [savedWords, setSavedWords] = useState<Record<string, string>>({});
  const [savingWord, setSavingWord] = useState<string | null>(null);
  const [report, setReport] = useState<ChatReport | null>(initialReport);
  const [showReport, setShowReport] = useState(Boolean(initialReport));
  const [reportPending, setReportPending] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [asrConfig, setAsrConfig] = useState<{ nemo: boolean; gemini: boolean } | null>(null);
  const [voiceBusy, setVoiceBusy] = useState(false);

  const bottom = useRef<HTMLDivElement | null>(null);
  const autoSpeakRef = useRef(autoSpeak);
  autoSpeakRef.current = autoSpeak;
  const voiceAutoStopRef = useRef<(blob: Blob) => void>(() => undefined);
  const sendRef = useRef<(text: string) => void>(() => undefined);
  const modeInfo = chatModeInfo(mode);
  const started = Boolean(currentId) || messages.length > 0;

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  const examples = useMemo(() => {
    if (language === "KOREAN") {
      return ["안녕하세요! 오늘 하루에 대해 이야기하고 싶어요.", "한국어로 연습하고 싶어요.", "오늘 기분이 좋아요."];
    }
    return modeInfo.examples;
  }, [language, modeInfo]);

  const handleVoice = useCallback((outcome: SpeechOutcome) => {
    const transcript = outcome.transcript.trim();
    if (transcript) sendRef.current(transcript);
  }, []);
  const speech = useSpeech(handleVoice, langCode);
  const recorder = useRecorder((blob) => voiceAutoStopRef.current(blob));

  useEffect(() => {
    let active = true;
    fetch("/api/transcribe")
      .then((res) => res.json())
      .then((data: { nemo?: boolean; gemini?: boolean }) => {
        if (active) setAsrConfig({ nemo: Boolean(data.nemo), gemini: Boolean(data.gemini) });
      })
      .catch(() => {
        if (active) setAsrConfig({ nemo: false, gemini: false });
      });
    return () => {
      active = false;
    };
  }, []);

  // NVIDIA NeMo тохируулсан бол серверийн ASR-г үргэлж ашиглана. Эсвэл хөтөч яриа танихгүй
  // үед Gemini аудио транскрипт руу шилжинэ.
  const serverVoice = Boolean(asrConfig?.nemo) || (Boolean(asrConfig?.gemini) && !speech.supported);

  const submitVoiceBlob = useCallback(async (blob: Blob) => {
    setVoiceBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("audio", blob, "recording.wav");
      const response = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = (await response.json()) as { transcript?: string; error?: string };
      if (!response.ok || !data.transcript) throw new Error(data.error ?? "Яриаг таньж чадсангүй. Дахин хэлээрэй.");
      sendRef.current(data.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа.");
    } finally {
      setVoiceBusy(false);
    }
  }, []);
  voiceAutoStopRef.current = (blob) => {
    void submitVoiceBlob(blob);
  };

  const translate = async (id: string, text: string) => {
    setTranslating(id);
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await response.json()) as { translation?: string; error?: string };
      if (!response.ok || !data.translation) throw new Error(data.error ?? "Орчуулж чадсангүй.");
      setTranslations((prev) => ({ ...prev, [id]: data.translation as string }));
    } catch (err) {
      setTranslations((prev) => ({ ...prev, [id]: err instanceof Error ? err.message : "Алдаа гарлаа." }));
    } finally {
      setTranslating(null);
    }
  };

  const saveWord = async (word: string, translation: string) => {
    if (savingWord) return;
    setSavingWord(word);
    try {
      const result = await addPersonalWord({ word, translation, source: "chat" });
      setSavedWords((prev) => ({ ...prev, [word]: result.message ?? (result.ok ? "Хадгалсан" : "Алдаа") }));
    } catch {
      setSavedWords((prev) => ({ ...prev, [word]: "Алдаа" }));
    } finally {
      setSavingWord(null);
    }
  };

  const sendMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || pending) return;
      if (!geminiConfigured) {
        setError("Gemini түлхүүр тохируулаагүй байна. .env.local файлд GEMINI_API_KEY оруулна уу.");
        return;
      }

      stopSpeaking();
      const tempId = `temp-${Date.now()}`;
      setMessages((prev) => [...prev, { id: tempId, role: "user", content: text, correction: null, explanationMn: null, suggestion: null }]);
      setInput("");
      setPending(true);
      setError(null);
      setShowReport(false);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId: currentId, message: text, topic: modeInfo.mn, mode }),
        });
        const data = (await response.json()) as {
          conversationId?: string;
          mode?: string;
          user?: ChatMessage;
          assistant?: (ChatMessage & { newWords?: { word: string; translation: string }[] }) | null;
          error?: string;
        };
        if (!response.ok || !data.assistant || !data.user) throw new Error(data.error ?? "AI хариу өгөсөнгүй.");

        if (!currentId && data.conversationId) {
          setCurrentId(data.conversationId);
          window.history.replaceState(null, "", `/conversation?c=${data.conversationId}`);
        }

        const user: UiMessage = {
          id: data.user.id,
          role: "user",
          content: data.user.content,
          correction: data.user.correction ?? null,
          explanationMn: data.user.explanationMn ?? null,
          suggestion: null,
        };
        const assistant: UiMessage = {
          id: data.assistant.id,
          role: "assistant",
          content: data.assistant.content,
          correction: null,
          explanationMn: null,
          suggestion: data.assistant.suggestion ?? null,
          newWords: Array.isArray(data.assistant.newWords) ? data.assistant.newWords : [],
        };
        setMessages((prev) => [...prev.filter((m) => m.id !== tempId), user, assistant]);
        if (autoSpeakRef.current) speak(assistant.content, 0.9, langCode);
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setError(err instanceof Error ? err.message : "Алдаа гарлаа.");
      } finally {
        setPending(false);
      }
    },
    [pending, geminiConfigured, currentId, mode, modeInfo, langCode],
  );
  sendRef.current = (text: string) => void sendMessage(text);

  const toggleMic = () => {
    if (pending || voiceBusy) return;
    stopSpeaking();
    if (serverVoice) {
      if (recorder.recording) {
        void recorder.stop().then((blob) => {
          if (blob) void submitVoiceBlob(blob);
          else setError("Бичлэг хоосон байна. Дахин хэлээрэй.");
        });
      } else {
        void recorder.start();
      }
      return;
    }
    if (speech.listening) {
      speech.stop();
      return;
    }
    speech.start();
  };

  const generateReport = async () => {
    if (!currentId) {
      setReportError("Тайлан авахын тулд эхлээд хэдэн мессеж бичээрэй.");
      return;
    }
    setReportPending(true);
    setReportError(null);
    stopSpeaking();
    try {
      const response = await fetch("/api/chat/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: currentId }),
      });
      const data = (await response.json()) as { report?: ChatReport; error?: string };
      if (!response.ok || !data.report) throw new Error(data.error ?? "Тайлан гаргаж чадсангүй.");
      setReport(data.report);
      setShowReport(true);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Алдаа гарлаа.");
    } finally {
      setReportPending(false);
    }
  };

  return (
    <div className="flex min-h-[560px] flex-col gap-3 lg:h-[calc(100vh-8rem)]">
      {!started ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CHAT_MODES.map((item) => {
            const active = item.id === mode;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                title={item.desc}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left transition ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--ink)]"
                    : "border-[var(--line)] bg-white/5 text-[var(--ink-muted)] hover:border-[var(--accent)]/50"
                }`}
              >
                <span aria-hidden className="text-lg">
                  {item.icon}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{item.mn}</span>
                  <span className="block truncate text-[10px] text-[var(--ink-subtle)]">{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-[var(--accent)]/15 text-[var(--accent)]">
            {modeInfo.icon} {modeInfo.mn}
          </span>
          <span className="chip bg-white/5 text-[var(--ink-muted)]">
            {lang.flag} {lang.name} · {level}
          </span>
          {serverVoice && asrConfig?.nemo ? (
            <span className="chip bg-white/5 text-[var(--ink-muted)]">🎤 NVIDIA NeMo</span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (autoSpeak) stopSpeaking();
              setAutoSpeak((prev) => !prev);
            }}
            className={`chip border transition ${
              autoSpeak
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                : "border-[var(--line)] bg-white/5 text-[var(--ink-subtle)]"
            }`}
            title="AI-ийн хариултыг дуугаар сонсох"
          >
            🔊 Дуугаар хариулах: {autoSpeak ? "Вкл" : "Off"}
          </button>
          <button
            type="button"
            onClick={generateReport}
            disabled={reportPending || !started || !geminiConfigured}
            className="chip border border-[var(--line)] bg-white/5 text-[var(--ink-muted)] transition hover:border-[var(--accent)]/50 disabled:opacity-50"
          >
            {reportPending ? "Тайлан гаргаж байна…" : "📋 Тайлан авах"}
          </button>
          <span className={`chip ${geminiConfigured ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200"}`}>
            {geminiConfigured ? "Gemini холбогдсон" : "Gemini тохируулаагүй"}
          </span>
        </div>
      </div>

      {reportError ? <p className="text-sm text-rose-300">{reportError}</p> : null}

      {showReport && report ? (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          <ReportPanel report={report} onSaveWord={saveWord} savedWords={savedWords} savingWord={savingWord} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowReport(false)} className="btn btn-ghost !px-4 !py-2 text-sm">
              ← Яриа руу буцах
            </button>
            <a href="/conversation" className="btn btn-primary !px-4 !py-2 text-sm">
              + Шинэ яриа эхлүүлэх
            </a>
          </div>
        </div>
      ) : (
        <div className="card min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="grid h-full place-items-center py-8 text-center">
              <div>
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-[#3d7dff]/30 to-[#6ec1ff]/20 text-3xl">
                  {modeInfo.icon}
                </div>
                <p className="mt-3 text-lg font-bold">{modeInfo.mn}</p>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">{modeInfo.desc}</p>
                <p className="mt-3 max-w-md text-xs text-[var(--ink-subtle)]">
                  🎙 микрофоноор ярь эсвэл доороос бич. AI алдааг засаж, монголоор тайлбарлаад, {lang.name.toLowerCase()} хэлээр
                  хариулах болно.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {examples.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setInput(example)}
                      className="chip border border-[var(--line)] bg-white/5 text-[var(--ink-muted)] transition hover:border-[var(--accent)]/50"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={message.role === "user" ? "flex justify-end" : "flex justify-start"}
            >
              <div className={`max-w-[88%] space-y-2 ${message.role === "user" ? "items-end text-right" : ""}`}>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    message.role === "user" ? "bg-[#3d7dff]/25 text-[var(--ink)]" : "bg-white/5 text-[var(--ink)]"
                  }`}
                >
                  {message.content}
                </div>

                {message.correction && message.correction !== "Алдаа байхгүй" ? (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-left text-xs text-amber-100">
                    <p className="font-semibold text-amber-200">Засвар</p>
                    <p className="mt-1">{message.correction}</p>
                    {message.explanationMn ? <p className="mt-1 text-amber-200/80">{message.explanationMn}</p> : null}
                  </div>
                ) : null}

                {message.suggestion ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-left text-xs text-emerald-100">
                    <span className="font-semibold text-emerald-200">Дараагийн хэллэг: </span>
                    {message.suggestion}
                  </div>
                ) : null}

                {message.role === "assistant" && message.newWords && message.newWords.length ? (
                  <div className="flex flex-wrap gap-2">
                    {message.newWords.map((item) => (
                      <span key={item.word} className="chip gap-1.5 border border-[var(--line)] bg-white/5 text-xs">
                        <span className="font-semibold">{item.word}</span>
                        <span className="text-[var(--ink-subtle)]">{item.translation}</span>
                        <button
                          type="button"
                          onClick={() => saveWord(item.word, item.translation)}
                          disabled={savingWord === item.word || Boolean(savedWords[item.word])}
                          className="font-semibold text-[var(--accent)] hover:underline disabled:opacity-60"
                        >
                          {savedWords[item.word] ? "✓" : "+ Үгсэнд"}
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}

                {message.role === "assistant" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speak(message.content, 0.9, langCode)}
                      className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    >
                      🔊 Сонсох
                    </button>
                    <button
                      type="button"
                      onClick={() => translate(message.id, message.content)}
                      disabled={translating === message.id}
                      className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    >
                      {translating === message.id ? "Орчуулж байна…" : "🇲🇳 Монгол орчуулга"}
                    </button>
                    {translations[message.id] ? (
                      <p className="w-full text-left text-xs text-[var(--ink-muted)]">{translations[message.id]}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </motion.div>
          ))}

          {pending ? (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl bg-white/5 px-4 py-3 text-sm text-[var(--ink-muted)]">
                <span className="typing-dot" />
                <span className="typing-dot [animation-delay:0.15s]" />
                <span className="typing-dot [animation-delay:0.3s]" />
                AI бодож байна…
              </div>
            </div>
          ) : null}
          <div ref={bottom} />
        </div>
      )}

      {speech.listening || recorder.recording || voiceBusy ? (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-2.5">
          <span className="flex h-5 items-end gap-0.5" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="voice-bar" style={{ animationDelay: `${i * 0.12}s` }} />
            ))}
          </span>
          <p className="min-w-0 flex-1 truncate text-sm text-rose-100">
            {recorder.recording
              ? "🎙 Бичиж байна… хэлээд ⏹ дарна уу"
              : voiceBusy
                ? "Яриаг таньж байна…"
                : speech.interim || "Сонсож байна… одоо яриарай"}
          </p>
          {speech.listening || recorder.recording ? (
            <button type="button" onClick={toggleMic} className="text-xs font-semibold text-rose-200">
              Зогсоох
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      {speech.error ? <p className="text-sm text-amber-300">{speech.error}</p> : null}
      {recorder.error ? <p className="text-sm text-amber-300">{recorder.error}</p> : null}
      {!serverVoice && !speech.supported ? (
        <p className="text-xs text-[var(--ink-subtle)]">
          Энэ хөтөч микрофоныг танихгүй байна. Chrome эсвэл Edge дээр дуугаар ярина уу. Одоо бол бичиж ярилцаарай.
        </p>
      ) : null}

      {!showReport ? (
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={toggleMic}
            disabled={pending || voiceBusy || (!serverVoice && !speech.supported)}
            aria-label={speech.listening || recorder.recording ? "Бичлэгийг зогсоох" : "Микрофоноор ярих"}
            className={`btn shrink-0 !h-[52px] !w-[52px] !rounded-full !p-0 text-xl ${
              speech.listening || recorder.recording ? "btn-record pulse" : "btn-ghost"
            }`}
          >
            {speech.listening || recorder.recording ? "⏹" : "🎙"}
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            rows={2}
            placeholder={`${lang.name} хэлээр ярь эсвэл бичээрэй… (Enter — илгээх)`}
            className="input-field min-h-[52px] flex-1 resize-none"
          />
          <button
            type="button"
            onClick={() => void sendMessage(input)}
            disabled={pending || !input.trim()}
            className="btn btn-primary !h-[52px] !px-5"
          >
            Илгээх
          </button>
        </div>
      ) : null}
    </div>
  );
}
