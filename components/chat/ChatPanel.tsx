"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { speak } from "@/lib/useSpeech";
import { languageInfo, speechLang, type Language } from "@/lib/languages";
import type { ChatMessage } from "@/lib/conversations";

const TOPICS = [
  "Өдөр тутмын яриа",
  "Аялал",
  "Ажил / Business",
  "IELTS Speaking",
  "Технологи",
  "Сургууль / Education",
];

type Props = {
  conversationId: string | null;
  topic: string | null;
  level: string;
  initialMessages: ChatMessage[];
  geminiConfigured: boolean;
  language?: Language;
};

export default function ChatPanel({
  conversationId,
  topic,
  level,
  initialMessages,
  geminiConfigured,
  language = "ENGLISH",
}: Props) {
  const lang = languageInfo(language);
  const langCode = speechLang(language);
  const examples = language === "KOREAN"
    ? ["안녕하세요! 제 이름은 ...", "오늘 하루에 대해 이야기하고 싶어요.", "한국어로 연습하고 싶어요."]
    : ["Hello! My name is ...", "I want to talk about my day.", "Can we practice for IELTS?"];
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(conversationId);
  const [selectedTopic, setSelectedTopic] = useState(topic ?? TOPICS[0]);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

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

  const send = async () => {
    const text = input.trim();
    if (!text || pending) return;
    if (!geminiConfigured) {
      setError("Gemini түлхүүр тохируулаагүй байна. .env.local файлд GEMINI_API_KEY оруулна уу.");
      return;
    }

    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, role: "user", content: text, correction: null, explanationMn: null, suggestion: null }]);
    setInput("");
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: currentId, message: text, topic: selectedTopic }),
      });
      const data = (await response.json()) as {
        conversationId?: string;
        user?: ChatMessage;
        assistant?: ChatMessage;
        error?: string;
      };
      if (!response.ok || !data.assistant || !data.user) throw new Error(data.error ?? "AI хариу өгсөнгүй.");

      if (!currentId && data.conversationId) {
        setCurrentId(data.conversationId);
        window.history.replaceState(null, "", `/conversation?c=${data.conversationId}`);
      }

      const user: ChatMessage = {
        id: data.user.id,
        role: "user",
        content: data.user.content,
        correction: data.user.correction ?? null,
        explanationMn: data.user.explanationMn ?? null,
        suggestion: null,
      };
      const assistant: ChatMessage = {
        id: data.assistant.id,
        role: "assistant",
        content: data.assistant.content,
        correction: null,
        explanationMn: null,
        suggestion: data.assistant.suggestion ?? null,
      };
      setMessages((prev) => [...prev.filter((m) => m.id !== tempId), user, assistant]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setError(err instanceof Error ? err.message : "Алдаа гарлаа.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-9rem)] min-h-[520px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {!currentId ? (
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#081426] px-3 py-2 text-sm"
            >
              {TOPICS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          ) : (
            <span className="chip bg-white/5 text-slate-300">{topic ?? selectedTopic}</span>
          )}
          <span className="chip bg-white/5 text-slate-400">
            {lang.flag} {lang.name} · {level}
          </span>
        </div>
        <span className={`chip ${geminiConfigured ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200"}`}>
          {geminiConfigured ? "Gemini AI холбогдсон" : "Gemini тохируулаагүй"}
        </span>
      </div>

      <div className="card flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <p className="text-lg font-semibold">{lang.name} хэлээр ярилцаж эхэлцгээе</p>
              <p className="mt-2 max-w-sm text-sm text-slate-400">
                Сэдэв сонгоод {lang.name.toLowerCase()} хэлээр бичээрэй. AI хариулахын зэрэгцээ алдааг засаж,
                монголоор тайлбарлана.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {examples.map((example) => (
                  <button key={example} onClick={() => setInput(example)} className="chip border border-white/10 bg-white/5 text-slate-300">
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
            <div className={`max-w-[85%] space-y-2 ${message.role === "user" ? "items-end text-right" : ""}`}>
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  message.role === "user" ? "bg-[#3d7dff]/25 text-white" : "bg-white/5 text-slate-100"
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

              {message.role === "assistant" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => speak(message.content, 0.85, langCode)} className="text-xs text-slate-400 hover:text-white">
                    🔊 Сонсох
                  </button>
                  <button
                    onClick={() => translate(message.id, message.content)}
                    disabled={translating === message.id}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    {translating === message.id ? "Орчуулж байна…" : "🇲🇳 Монгол орчуулга"}
                  </button>
                  {translations[message.id] ? <p className="w-full text-xs text-slate-400">{translations[message.id]}</p> : null}
                </div>
              ) : null}
            </div>
          </motion.div>
        ))}

        {pending ? (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-slate-400">AI бичиж байна…</div>
          </div>
        ) : null}
        <div ref={bottom} />
      </div>

      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={2}
          placeholder={`${lang.name} хэлээр бичээрэй… (Enter — илгээх, Shift+Enter — шинэ мөр)`}
          className="flex-1 resize-none rounded-xl border border-white/10 bg-[#081426] px-4 py-3 text-sm outline-none focus:border-[#6ec1ff]/60"
        />
        <button onClick={send} disabled={pending || !input.trim()} className="btn btn-primary !px-5">
          Илгээх
        </button>
      </div>
    </div>
  );
}
