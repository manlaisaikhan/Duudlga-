import "server-only";

const BASE_URL = (process.env.NEMO_API_URL ?? "").replace(/\/+$/, "");
const API_KEY = process.env.NEMO_API_KEY ?? "";

export const nemoConfigured = Boolean(BASE_URL);

export type NemoTranscription = { text: string; provider: "nemo"; model?: string };

function authHeaders(): Record<string, string> {
  return API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {};
}

async function connectionError(): Promise<Error> {
  return new Error("NVIDIA NeMo серверт холбогдож чадсангүй. NEMO_API_URL-аа шалгана уу.");
}

/** NeMo ASR сервер рүү 16 kHz WAV илгээж, хэлсэн үгийг буцаана. */
export async function transcribeWithNemo(wav: Uint8Array, language = "ENGLISH"): Promise<NemoTranscription> {
  if (!BASE_URL) throw new Error("NEMO_NOT_CONFIGURED");

  const form = new FormData();
  form.append("audio", new Blob([wav as unknown as BlobPart], { type: "audio/wav" }), "recording.wav");
  form.append("language", language === "KOREAN" ? "ko" : "en");

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/transcribe`, {
      method: "POST",
      headers: authHeaders(),
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(60000),
    });
  } catch {
    throw await connectionError();
  }

  if (!response.ok) {
    let detail = "";
    try {
      const data = (await response.json()) as { detail?: string };
      detail = String(data.detail ?? "");
    } catch {
      detail = (await response.text().catch(() => "")).slice(0, 160);
    }
    if (response.status === 422) throw new Error("NEMO_LANGUAGE_UNAVAILABLE");
    throw new Error(`NVIDIA NeMo алдаа (${response.status})${detail ? `: ${detail.slice(0, 160)}` : ""}`);
  }

  const data = (await response.json()) as { text?: string; model?: string };
  const text = String(data.text ?? "").trim();
  if (!text) throw new Error("NEMO_EMPTY");
  return { text, provider: "nemo", model: data.model };
}

/** NeMo TTS серверээс WAV аудио буцаана (NEMO_TTS_MODEL тохируулсан үед). */
export async function synthesizeWithNemo(text: string, lang: "en" | "ko" = "en", speakerIndex = 0) {
  if (!BASE_URL) throw new Error("NEMO_NOT_CONFIGURED");
  const response = await fetch(`${BASE_URL}/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ text, lang, speaker_index: speakerIndex }),
    cache: "no-store",
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) {
    let detail = "";
    try {
      const data = (await response.json()) as { detail?: string };
      detail = String(data.detail ?? "");
    } catch {
      detail = (await response.text().catch(() => "")).slice(0, 160);
    }
    throw new Error(`NVIDIA NeMo TTS алдаа (${response.status})${detail ? `: ${detail.slice(0, 160)}` : ""}`);
  }
  return response;
}
