"use client";

/**
 * tiny-voca (https://github.com/n4ze3m/tiny-voca) — 4.5M параметрийн жижиг
 * английн TTS. `public/tiny-voca/` доторх JS болон GGUF файлыг браузер дээр
 * шууд ачаалж ажиллуулна.
 */

type PhonemizeResult = { ids: number[]; stress: number[]; symbols: string[] };

type Phonemizer = {
  phonemize: (text: string) => PhonemizeResult;
};

type Utterance = { ids: number[]; stress: number[]; phonemes?: string };

type TinyVocaInstance = {
  config: { sample_rate: number; max_tokens: number };
  voices: string[];
  synthesize: (
    ids: number[],
    stress: number[],
    options?: { voice?: string; speed?: number; seed?: number },
  ) => { audio: Float32Array };
};

type TinyVocaModules = {
  readGGUF: (buffer: ArrayBuffer) => unknown;
  TinyVoca: new (file: unknown) => TinyVocaInstance;
};

type EngineModule = {
  fromGGUF: (file: unknown) => Promise<Phonemizer>;
};

type TextModule = {
  utterancesOf: (text: string, phonemizer: Phonemizer, limit: number) => Utterance[];
  limited: (audio: Float32Array) => Float32Array;
};

type Ready = {
  voca: TinyVocaInstance;
  phonemizer: Phonemizer;
  utterancesOf: TextModule["utterancesOf"];
  limited: TextModule["limited"];
};

const BASE = "/tiny-voca";

let ready: Promise<Ready> | null = null;

export function loadTinyVoca(): Promise<Ready> {
  if (!ready) {
    ready = (async () => {
      const [model, engine, text] = (await Promise.all([
        import(/* webpackIgnore: true */ `${BASE}/tiny-voca.js`),
        import(/* webpackIgnore: true */ `${BASE}/dizione/engine.js`),
        import(/* webpackIgnore: true */ `${BASE}/text.js`),
      ])) as [TinyVocaModules, EngineModule, TextModule];

      const response = await fetch(`${BASE}/tiny-voca.gguf`);
      if (!response.ok) throw new Error(`tiny-voca.gguf: ${response.status}`);
      const file = model.readGGUF(await response.arrayBuffer());
      const voca = new model.TinyVoca(file);
      const phonemizer = await engine.fromGGUF(file);
      return { voca, phonemizer, utterancesOf: text.utterancesOf, limited: text.limited };
    })().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

export type TinyVocaAudio = { audio: Float32Array; sampleRate: number };

export async function synthesizeTinyVoca(
  text: string,
  voice = "M2",
  speed = 1,
): Promise<TinyVocaAudio> {
  const { voca, phonemizer, utterancesOf, limited } = await loadTinyVoca();
  const selected = voca.voices.includes(voice) ? voice : voca.voices[0];
  const utterances = utterancesOf(text, phonemizer, voca.config.max_tokens - 12);
  if (!utterances.length) throw new Error("TINY_VOCA_EMPTY");

  const chunks: Float32Array[] = [];
  let total = 0;
  for (const [seed, utterance] of utterances.entries()) {
    const { audio } = voca.synthesize(utterance.ids, utterance.stress, { voice: selected, speed, seed });
    if (audio?.length) {
      chunks.push(audio);
      total += audio.length;
    }
  }
  if (!total) throw new Error("TINY_VOCA_EMPTY");

  const whole = new Float32Array(total);
  let at = 0;
  for (const chunk of chunks) {
    whole.set(chunk, at);
    at += chunk.length;
  }

  return { audio: limited(whole), sampleRate: voca.config.sample_rate };
}
