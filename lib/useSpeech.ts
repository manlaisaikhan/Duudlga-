"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SpeechOutcome = {
  transcript: string;
  confidence: number;
  durationMs: number;
};

type Constructor = new () => RecognitionLike;

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechEventLike = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [alt: number]: { transcript: string; confidence: number };
    };
  };
};

function getConstructor(): Constructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: Constructor;
    webkitSpeechRecognition?: Constructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const SILENCE_STOP_MS = 2600;
const MAX_LISTEN_MS = 15000;

export function useSpeech(onResult: (outcome: SpeechOutcome) => void, lang = "en-US") {
  const callback = useRef(onResult);
  callback.current = onResult;

  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<RecognitionLike | null>(null);
  const startedAt = useRef(0);
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalTextRef = useRef("");
  const liveTextRef = useRef("");

  useEffect(() => {
    setSupported(getConstructor() !== null);
    return () => {
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      if (maxTimer.current) clearTimeout(maxTimer.current);
      try {
        recognition.current?.abort();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    if (maxTimer.current) clearTimeout(maxTimer.current);
    silenceTimer.current = null;
    maxTimer.current = null;
  }, []);

  const stop = useCallback(() => {
    try {
      recognition.current?.stop();
    } catch {
      /* ignore */
    }
  }, []);

  const start = useCallback(() => {
    const Ctor = getConstructor();
    if (!Ctor) {
      setError("Энэ хөтөч микрофоны танихыг дэмжихгүй байна. Chrome эсвэл Edge ашиглана уу.");
      return;
    }

    setError(null);
    setInterim("");
    clearTimers();
    finalTextRef.current = "";
    liveTextRef.current = "";

    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;

    const scheduleSilenceStop = () => {
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      silenceTimer.current = setTimeout(() => {
        try {
          rec.stop();
        } catch {
          /* ignore */
        }
      }, SILENCE_STOP_MS);
    };

    rec.onresult = (event) => {
      let live = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalTextRef.current = `${finalTextRef.current} ${transcript}`.trim();
        } else {
          live = `${live} ${transcript}`.trim();
        }
      }
      liveTextRef.current = live;
      setInterim(live);
      scheduleSilenceStop();
    };

    rec.onerror = (event) => {
      const map: Record<string, string> = {
        "not-allowed": "Микрофоны зөвшөөрөл өгөөгүй байна. Браузерын тохиргооноос зөвшөөрнө үү.",
        "service-not-allowed": "Микрофоны зөвшөөрөл хаагдсан байна.",
        "no-speech": "Юу ч сонсогдсонгүй. Дахин чанга хэлээрэй.",
        network: "Хөтчийн яриа таних сүлжээнд холбогдсонгүй. Дахин оролдоно уу.",
        aborted: "",
      };
      const message = map[event.error] ?? `Алдаа: ${event.error}`;
      if (message) setError(message);
    };

    rec.onend = () => {
      clearTimers();
      recognition.current = null;
      setListening(false);
      setInterim("");
      const transcript = (finalTextRef.current || liveTextRef.current).trim();
      callback.current({
        transcript,
        confidence: 1,
        durationMs: Date.now() - startedAt.current,
      });
    };

    recognition.current = rec;
    startedAt.current = Date.now();
    try {
      rec.start();
      setListening(true);
      maxTimer.current = setTimeout(() => {
        try {
          rec.stop();
        } catch {
          /* ignore */
        }
      }, MAX_LISTEN_MS);
    } catch {
      setError("Микрофоныг эхлүүлж чадсангүй. Дахин оролдоно уу.");
    }
  }, [lang, clearTimers]);

  return { supported, listening, interim, error, start, stop, setError };
}

let audioContext: AudioContext | null = null;
let activeSources: AudioBufferSourceNode[] = [];
let speakToken = 0;
const audioCache = new Map<string, AudioBuffer>();

type AudioContextCtor = new () => AudioContext;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext) audioContext = new Ctor();
  if (audioContext.state === "suspended") void audioContext.resume().catch(() => undefined);
  return audioContext;
}

function playBuffer(context: AudioContext, buffer: AudioBuffer) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.onended = () => {
    activeSources = activeSources.filter((item) => item !== source);
  };
  source.start();
  activeSources.push(source);
}

export function stopSpeaking() {
  speakToken += 1;
  for (const source of activeSources) {
    try {
      source.stop();
    } catch {
      /* ignore */
    }
    source.disconnect();
  }
  activeSources = [];
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function browserSpeak(clean: string, rate: number, lang = "en-US") {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = lang;
  utterance.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.split("-")[0];
  const voice = voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith(prefix));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

/** Google Translate дуу хоолой — англи, солонгос хоёуланд тод, ойлгомжтой. */
async function tryGoogleTts(clean: string, langBase: string, context: AudioContext, token: number): Promise<boolean> {
  const key = `${langBase}|${clean}`;
  const cached = audioCache.get(key);
  if (cached) {
    if (token === speakToken) {
      if (context.state === "suspended") await context.resume().catch(() => undefined);
      playBuffer(context, cached);
    }
    return true;
  }

  const response = await fetch("/api/tts/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: clean, lang: langBase }),
  });
  if (!response.ok) return false;
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("audio/")) return false;

  const data = await response.arrayBuffer();
  if (token !== speakToken) return true;
  const decoded = await context.decodeAudioData(data);
  if (audioCache.size > 100) audioCache.clear();
  audioCache.set(key, decoded);
  if (token !== speakToken) return true;
  if (context.state === "suspended") await context.resume().catch(() => undefined);
  playBuffer(context, decoded);
  return true;
}

/**
 * Дуу хоолойн дараалал:
 * 1. Google Translate TTS (/api/tts/google) — англи + солонгос
 * 2. tiny-voca — браузер дээр ажилладаг жижиг загвар (зөвхөн англи)
 * 3. ChatTTS — CHATTTS_API_URL тохируулсан үед /api/tts (зөвхөн англи)
 * 4. Браузерын speechSynthesis — сүүлийн нөөц
 */
export async function speak(text: string, rate = 0.85, lang = "en-US") {
  if (typeof window === "undefined") return;
  const clean = text.replace(/[/]/g, " ").trim();
  if (!clean) return;

  stopSpeaking();
  const token = speakToken;
  const langBase = lang.toLowerCase().split("-")[0];
  const googleLang = langBase === "ko" ? "ko" : "en";
  const context = getContext();

  // 1. Google Translate
  if (context) {
    try {
      const played = await tryGoogleTts(clean, googleLang, context, token);
      if (played || token !== speakToken) return;
    } catch {
      /* дараагийн нөөц рүү */
    }
  }
  if (token !== speakToken) return;

  // 2. tiny-voca (зөвхөн англи)
  if (langBase === "en") {
    try {
      const { synthesizeTinyVoca } = await import("@/lib/tinyVoca");
      const { audio, sampleRate } = await synthesizeTinyVoca(
        clean,
        "M2",
        Math.min(1.25, Math.max(0.75, rate)),
      );
      if (token !== speakToken) return;
      if (context && context.state === "running" && audio.length) {
        const buffer = context.createBuffer(1, audio.length, sampleRate);
        buffer.copyToChannel(new Float32Array(audio), 0);
        playBuffer(context, buffer);
        return;
      }
    } catch {
      /* tiny-voca боломжгүй — дараагийн сонголт */
    }
  }
  if (token !== speakToken) return;

  // 3. ChatTTS сервер (зөвхөн англи)
  if (langBase === "en") {
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, speed: Math.round(rate * 5) }),
      });
      if (token !== speakToken) return;
      const type = response.headers.get("content-type") ?? "";
      if (response.ok && type.startsWith("audio/") && context) {
        const data = await response.arrayBuffer();
        if (token !== speakToken) return;
        const decoded = await context.decodeAudioData(data);
        if (token === speakToken && context.state === "running") {
          playBuffer(context, decoded);
          return;
        }
      }
    } catch {
      /* ChatTTS боломжгүй — браузерын дуу хоолой */
    }
  }
  if (token !== speakToken) return;

  // 4. Браузер
  browserSpeak(clean, rate, lang);
}
