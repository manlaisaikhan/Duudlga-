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

export function useSpeech(onResult: (outcome: SpeechOutcome) => void, lang = "en-US") {
  const callback = useRef(onResult);
  callback.current = onResult;

  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<RecognitionLike | null>(null);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSupported(getConstructor() !== null);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      try {
        recognition.current?.abort();
      } catch {
        /* ignore */
      }
    };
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

    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 3;

    let finalText = "";
    let confidence = 0;

    rec.onresult = (event) => {
      let live = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText = `${finalText} ${result[0].transcript}`.trim();
          confidence = Math.max(confidence, result[0].confidence || 0);
        } else {
          live = `${live} ${result[0].transcript}`.trim();
        }
      }
      setInterim(live);
    };

    rec.onerror = (event) => {
      const map: Record<string, string> = {
        "not-allowed": "Микрофоны зөвшөөрөл өгөөгүй байна. Браузерын тохиргооноос зөвшөөрнө үү.",
        "service-not-allowed": "Микрофоны зөвшөөрөл хаагдсан байна.",
        "no-speech": "Юу ч сонсогдсонгүй. Дахин чанга хэлээрэй.",
        network: "Сүлжээний алдаа. Интернэт холболтоо шалгана уу.",
        aborted: "",
      };
      const message = map[event.error] ?? `Алдаа: ${event.error}`;
      if (message) setError(message);
    };

    rec.onend = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      recognition.current = null;
      setListening(false);
      setInterim("");
      callback.current({
        transcript: finalText.trim(),
        confidence,
        durationMs: Date.now() - startedAt.current,
      });
    };

    recognition.current = rec;
    startedAt.current = Date.now();
    try {
      rec.start();
      setListening(true);
      timer.current = setTimeout(() => {
        try {
          rec.stop();
        } catch {
          /* ignore */
        }
      }, 12000);
    } catch {
      setError("Микрофоныг эхлүүлж чадсангүй. Дахин оролдоно уу.");
    }
  }, [lang]);

  return { supported, listening, interim, error, start, stop, setError };
}

let audioContext: AudioContext | null = null;
let activeSources: AudioBufferSourceNode[] = [];
let speakToken = 0;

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

/**
 * Дуу хоолойн дараалал:
 * 1. tiny-voca — браузер дээр шууд ажилладаг жижиг загвар (public/tiny-voca)
 * 2. ChatTTS — CHATTTS_API_URL тохируулсан үед /api/tts
 * 3. Браузерын speechSynthesis — сүүлийн нөөц
 */
export async function speak(text: string, rate = 0.85, lang = "en-US") {
  if (typeof window === "undefined") return;
  const clean = text.replace(/[/]/g, " ").trim();
  if (!clean) return;

  stopSpeaking();
  const token = speakToken;

  // tiny-voca болон ChatTTS нь зөвхөн англи хэлтэй тул бусад хэлэнд
  // шууд браузерын дуу хоолойг ашиглана.
  if (!lang.toLowerCase().startsWith("en")) {
    browserSpeak(clean, rate, lang);
    return;
  }

  // Хэрэглэгчийн товшилтын үед AudioContext-ийг сэрээж авах (Safari/Chrome).
  const context = getContext();

  // 1. tiny-voca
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

  if (token !== speakToken) return;

  // 2. ChatTTS сервер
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

  if (token !== speakToken) return;
  browserSpeak(clean, rate, lang);
}
