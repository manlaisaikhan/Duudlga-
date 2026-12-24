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

let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let speakToken = 0;

export function stopSpeaking() {
  speakToken += 1;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function browserSpeak(clean: string, rate: number) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = "en-US";
  utterance.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang === "en-US") ?? voices.find((v) => v.lang.startsWith("en"));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

/**
 * Эхлээд серверийн ChatTTS (`/api/tts`)-ийг оролдоно. Сервер тохируулаагүй
 * эсвэл алдаа гарвал браузерын speechSynthesis руу буцна.
 */
export async function speak(text: string, rate = 0.85) {
  if (typeof window === "undefined") return;
  const clean = text.replace(/[/]/g, " ").trim();
  if (!clean) return;

  stopSpeaking();
  const token = speakToken;

  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean, speed: Math.round(rate * 5) }),
    });
    if (token !== speakToken) return;
    const type = response.headers.get("content-type") ?? "";
    if (response.ok && type.startsWith("audio/")) {
      const blob = await response.blob();
      if (token !== speakToken) return;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      currentAudio = audio;
      currentUrl = url;
      audio.onended = audio.onerror = () => {
        if (currentAudio === audio) {
          currentAudio = null;
          URL.revokeObjectURL(url);
          if (currentUrl === url) currentUrl = null;
        }
      };
      await audio.play();
      return;
    }
  } catch {
    /* ChatTTS боломжгүй — браузерын дуу хоолой ашиглана */
  }

  if (token !== speakToken) return;
  browserSpeak(clean, rate);
}
