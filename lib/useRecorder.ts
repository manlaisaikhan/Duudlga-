"use client";

import { useCallback, useRef, useState } from "react";

const TARGET_RATE = 16000;

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  let data = samples;
  if (sampleRate !== TARGET_RATE && samples.length) {
    const ratio = sampleRate / TARGET_RATE;
    const length = Math.floor(samples.length / ratio);
    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const pos = i * ratio;
      const low = Math.floor(pos);
      const high = Math.min(low + 1, samples.length - 1);
      const weight = pos - low;
      out[i] = samples[low] * (1 - weight) + samples[high] * weight;
    }
    data = out;
  }

  const buffer = new ArrayBuffer(44 + data.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + data.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, TARGET_RATE, true);
  view.setUint32(28, TARGET_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, data.length * 2, true);

  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Микрофоноос PCM бичиж 16 kHz WAV болгоно.
 * `onAutoStop` өгвөл дээд хугацаа (анхдагч 30 сек) хүрэхэд бичлэгийг өөрөө илгээнэ.
 */
export function useRecorder(onAutoStop?: (blob: Blob) => void, maxMs = 30000) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chunks = useRef<Float32Array[]>([]);
  const context = useRef<AudioContext | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const node = useRef<ScriptProcessorNode | null>(null);
  const rate = useRef(TARGET_RATE);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoStopRef = useRef(onAutoStop);
  autoStopRef.current = onAutoStop;

  const cleanup = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    try {
      node.current?.disconnect();
    } catch {
      /* ignore */
    }
    node.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    void context.current?.close().catch(() => undefined);
    context.current = null;
  }, []);

  const stop = useCallback(async (): Promise<Blob | null> => {
    setRecording(false);
    if (!context.current) return null;
    const sampleRate = rate.current;
    cleanup();
    const total = chunks.current.reduce((sum, chunk) => sum + chunk.length, 0);
    if (!total) return null;
    const merged = new Float32Array(total);
    let offset = 0;
    for (const chunk of chunks.current) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    chunks.current = [];
    return encodeWav(merged, sampleRate);
  }, [cleanup]);

  const start = useCallback(async () => {
    setError(null);
    chunks.current = [];
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      stream.current = media;

      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) throw new Error("Энэ хөтөч бичлэгийг дэмжихгүй байна.");

      // Зарим хөтөч (Safari/iOS) 16 kHz AudioContext дэмждэггүй — анхдагч хурдаар бичээд WAV болгохдоо хөрвүүлнэ.
      let ctx: AudioContext;
      try {
        ctx = new AudioCtor({ sampleRate: TARGET_RATE });
      } catch {
        ctx = new AudioCtor();
      }
      context.current = ctx;
      rate.current = ctx.sampleRate;
      await ctx.resume();

      const source = ctx.createMediaStreamSource(media);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      node.current = processor;
      processor.onaudioprocess = (event) => {
        chunks.current.push(new Float32Array(event.inputBuffer.getChannelData(0)));
      };
      source.connect(processor);
      processor.connect(ctx.destination);

      setRecording(true);
      timer.current = setTimeout(() => {
        void stop().then((blob) => {
          if (blob && autoStopRef.current) autoStopRef.current(blob);
        });
      }, maxMs);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      const message =
        raw.includes("Permission") || raw.includes("denied") || raw.includes("NotAllowed")
          ? "Микрофоны зөвшөөрөл өгөөгүй байна. Браузерын хаягийн зүүн талын тэмдгээс зөвшөөрнө үү."
          : raw.includes("NotFound") || raw.includes("Devices")
            ? "Микрофон олдсонгүй. Төхөөрөмжөө шалгана уу."
            : raw || "Микрофон нээж чадсангүй.";
      setError(message);
      cleanup();
      setRecording(false);
    }
  }, [cleanup, stop, maxMs]);

  return { recording, error, start, stop, setError };
}
