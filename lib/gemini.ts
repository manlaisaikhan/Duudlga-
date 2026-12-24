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

const SYSTEM = `You are "Duudlga", a friendly English speaking partner for Mongolian learners.
Rules:
- Reply in English. Keep each reply 2-4 short sentences and end with one question.
- Match the learner's CEFR level: use simple words for A1/A2, richer words for B2 and up.
- If the learner writes Mongolian, still reply in English and give the Mongolian explanation field in Mongolian.
- Correct only real mistakes. If the sentence is correct, set correction to "Алдаа байхгүй".
- explanationMn must be in Mongolian and explain why the correction matters in one short sentence.
- suggestion is one useful English phrase the learner can use next, with a short Mongolian hint in parentheses.

Return only JSON with keys: reply, correction, explanationMn, suggestion.`;

export async function chatReply(params: { level: string; topic: string; history: ChatTurn[]; message: string }): Promise<ChatReply> {
  const ai = client();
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
      systemInstruction: SYSTEM,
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

export async function translateToMongolian(text: string): Promise<string> {
  const ai = client();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [{ text: `Translate this English text into natural Mongolian. Return only the translation.\n\n${text}` }],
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
