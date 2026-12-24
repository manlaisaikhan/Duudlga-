import "server-only";

import { GoogleGenAI } from "@google/genai";

const KEY = process.env.GEMINI_API_KEY;
export const geminiConfigured = Boolean(KEY);

const MODEL = "gemini-2.5-flash";

function client() {
  if (!KEY) throw new Error("GEMINI_NOT_CONFIGURED");
  return new GoogleGenAI({ apiKey: KEY });
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type ChatReply = {
  reply: string;
  correction: string;
  explanationMn: string;
  suggestion: string;
};

function chatSystem(language: string): string {
  const target = language === "KOREAN" ? "Korean" : "English";
  return `You are "Duudlga", a friendly ${target} speaking partner for Mongolian learners.
Rules:
- Reply in ${target}. Keep each reply 2-4 short sentences and end with one question.
- Match the learner's CEFR level: use simple words for A1/A2, richer words for B2 and up.
- If the learner writes Mongolian, still reply in ${target} and give the Mongolian explanation field in Mongolian.
- Correct only real mistakes (for Korean include spacing and particle mistakes). If the sentence is correct, set correction to "Алдаа байхгүй".
- explanationMn must be in Mongolian and explain why the correction matters in one short sentence.
- suggestion is one useful ${target} phrase the learner can use next, with a short Mongolian hint in parentheses.

Return only JSON with keys: reply, correction, explanationMn, suggestion.`;
}

export async function chatReply(params: {
  level: string;
  topic: string;
  history: ChatTurn[];
  message: string;
  language?: string;
}): Promise<ChatReply> {
  const ai = client();
  const system = chatSystem(params.language ?? "ENGLISH");
  const history = params.history
    .slice(-12)
    .map((turn) => `${turn.role === "user" ? "Learner" : "Partner"}: ${turn.content}`)
    .join("\n");

  const prompt = `Learner level: ${params.level}
Topic: ${params.topic}
Conversation so far:
${history || "(start of conversation)"}

Learner's new message: ${params.message}

Return the JSON now.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      temperature: 0.8,
    },
  });

  const text = response.text ?? "";
  const parsed = parseJson(text);
  if (!parsed) throw new Error("AI хариу уншигдсангүй. Дахин оролдоно уу.");

  return {
    reply: String(parsed.reply ?? "").trim() || "Let's keep going. What do you think?",
    correction: String(parsed.correction ?? "Алдаа байхгүй").trim(),
    explanationMn: String(parsed.explanationMn ?? "").trim(),
    suggestion: String(parsed.suggestion ?? "").trim(),
  };
}

export type SpeechCheck = {
  transcript: string;
  feedback: string[];
};

function speechSystem(language: string): string {
  const name = language === "KOREAN" ? "Korean" : "English";
  const spelling = language === "KOREAN" ? "normal Korean Hangul spelling with correct spacing" : "normal English spelling";
  return `You check the ${name} pronunciation of Mongolian learners.
You get one short recording and the reference text the learner had to read.
Rules:
- transcript: write exactly what you hear, in ${spelling}.
- feedback: 1-3 short sentences in Mongolian. Name the exact words or sounds that were unclear or different.
- If the learner said everything clearly, say so.
- Do not give a numeric score.

Return only JSON with keys: transcript (string), feedback (array of strings).`;
}

/** Бичлэгийг Gemini-ээр сонсуулж, хэлсэн үгийг нь гаргуулна. */
export async function checkSpeech(
  wav: Uint8Array,
  referenceText: string,
  language = "ENGLISH",
): Promise<SpeechCheck> {
  const ai = client();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: "audio/wav", data: Buffer.from(wav).toString("base64") } },
          { text: `Reference text: "${referenceText}"\nListen to the audio and return the JSON now.` },
        ],
      },
    ],
    config: {
      systemInstruction: speechSystem(language),
      responseMimeType: "application/json",
      temperature: 0.2,
    },
  });

  const parsed = parseJson(response.text ?? "");
  if (!parsed) throw new Error("AI бичлэгийг ойлгосонгүй. Дахин хэлээрэй.");

  const feedback = Array.isArray(parsed.feedback)
    ? parsed.feedback.map((line) => String(line).trim()).filter(Boolean)
    : [];

  return {
    transcript: String(parsed.transcript ?? "").trim(),
    feedback: feedback.slice(0, 3),
  };
}

export async function translateToMongolian(text: string): Promise<string> {
  const ai = client();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [{ text: `Translate this text into natural Mongolian. Return only the translation.\n\n${text}` }],
      },
    ],
    config: { temperature: 0.2 },
  });
  return (response.text ?? "").trim();
}

function parseJson(raw: string): Record<string, unknown> | null {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}
