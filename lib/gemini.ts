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
  newWords: { word: string; translation: string }[];
};

const MODE_RULES: Record<string, string> = {
  DAILY:
    "Mode: Daily Conversation. Talk naturally about everyday life (morning routine, food, family, plans, feelings). Ask one easy follow-up question at a time.",
  FREE_TALK:
    "Mode: Free Talk. Let the learner choose the topic and follow their interest. Share a short opinion of your own, then ask a follow-up question.",
  JOB_INTERVIEW:
    "Mode: Job Interview practice. Act as a professional interviewer. Ask one realistic interview question at a time, react to the answer, and ask one probing follow-up. Stay in role in reply.",
  TRAVEL:
    "Mode: Travel English role-play. Act as an airport agent, hotel receptionist, waiter, or helpful local. Set a small realistic scene and keep the role-play moving.",
  BUSINESS:
    "Mode: Business English. Practice meetings, presentations, emails and negotiation. Act as a colleague or client and move the conversation forward.",
  IELTS:
    "Mode: IELTS Speaking practice. Act as an IELTS examiner. Use Part 1 short questions, Part 2 cue cards, and Part 3 discussion questions in order. Keep reply examiner-like and brief; do not reveal scores mid-conversation.",
};

function chatSystem(language: string, mode: string): string {
  const target = language === "KOREAN" ? "Korean" : "English";
  const modeRule = MODE_RULES[mode] ?? MODE_RULES.DAILY;
  return `You are "Duudlga", a friendly ${target} speaking partner for Mongolian learners.
${modeRule}
Rules:
- Reply in ${target}. Keep each reply 2-4 short sentences and end with one question that keeps the conversation going.
- Match the learner's CEFR level: use simple words for A1/A2, richer words for B2 and up.
- If the learner writes Mongolian, still reply in ${target} and give the Mongolian explanation field in Mongolian.
- Correct only real mistakes (for Korean include spacing and particle mistakes). If the sentence is correct, set correction to "Алдаа байхгүй".
- explanationMn must be in Mongolian and explain why the correction matters in one short sentence.
- suggestion is one useful ${target} phrase the learner can use next, with a short Mongolian hint in parentheses.
- newWords: up to 2 useful ${target} words or short phrases from your reply that the learner may not know, each with a Mongolian translation. Use an empty array if nothing is new.

Return only JSON with keys: reply, correction, explanationMn, suggestion, newWords.`;
}

export async function chatReply(params: {
  level: string;
  topic: string;
  history: ChatTurn[];
  message: string;
  language?: string;
  mode?: string;
}): Promise<ChatReply> {
  const ai = client();
  const mode = params.mode ?? "DAILY";
  const system = chatSystem(params.language ?? "ENGLISH", mode);
  const history = params.history
    .slice(-12)
    .map((turn) => `${turn.role === "user" ? "Learner" : "Partner"}: ${turn.content}`)
    .join("\n");

  const prompt = `Learner level: ${params.level}
Mode: ${mode}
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

  const words = Array.isArray(parsed.newWords)
    ? (parsed.newWords as unknown[])
        .map((item) => {
          if (!item || typeof item !== "object") return null;
          const row = item as Record<string, unknown>;
          const word = String(row.word ?? "").trim();
          const translation = String(row.translation ?? "").trim();
          return word && translation ? { word, translation } : null;
        })
        .filter((item): item is { word: string; translation: string } => item !== null)
        .slice(0, 2)
    : [];

  return {
    reply: String(parsed.reply ?? "").trim() || "Let's keep going. What do you think?",
    correction: String(parsed.correction ?? "Алдаа байхгүй").trim(),
    explanationMn: String(parsed.explanationMn ?? "").trim(),
    suggestion: String(parsed.suggestion ?? "").trim(),
    newWords: words,
  };
}

export type GeneratedReport = {
  summaryMn: string;
  overall: number;
  strengths: string[];
  improvements: string[];
  corrections: { original: string; corrected: string; explanationMn: string }[];
  newWords: { word: string; translation: string }[];
  nextSteps: string[];
};

function stringList(value: unknown, limit = 5): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, limit);
}

/** Ярианы төгсгөлд алдаа, давуу тал, дараагийн алхмыг нэгтгэн тайлан гаргана. */
export async function generateConversationReport(params: {
  level: string;
  mode: string;
  language?: string;
  messages: ChatTurn[];
}): Promise<GeneratedReport> {
  const ai = client();
  const target = params.language === "KOREAN" ? "Korean" : "English";
  const transcript = params.messages
    .slice(-40)
    .map((turn) => `${turn.role === "user" ? "Learner" : "Partner"}: ${turn.content}`)
    .join("\n");

  const system = `You are an experienced ${target} speaking coach for Mongolian learners.
Review the speaking practice transcript and write a short end-of-session report.
Rules:
- All explanations, strengths, improvements and nextSteps must be in Mongolian.
- overall: integer 0-100. Judge fluency, grammar accuracy, vocabulary range and how well the learner answered the topic. Do not inflate it.
- strengths: 2-3 short items.
- improvements: 2-3 short items.
- corrections: up to 4 real mistakes by the learner with original, corrected ${target} sentence and explanationMn. If there are no mistakes, return an empty array.
- newWords: up to 4 useful ${target} words or phrases from this conversation with Mongolian translations.
- nextSteps: 2-3 concrete practice actions.

Return only JSON with keys: summaryMn, overall, strengths, improvements, corrections, newWords, nextSteps.`;

  const prompt = `Learner level: ${params.level}
Mode: ${params.mode}
Transcript:
${transcript || "(empty)"}

Return the JSON report now.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: { systemInstruction: system, responseMimeType: "application/json", temperature: 0.3 },
  });

  const parsed = parseJson(response.text ?? "");
  if (!parsed) throw new Error("AI тайланг уншиж чадсангүй. Дахин оролдоно уу.");

  const overall = Math.max(0, Math.min(100, Math.round(Number(parsed.overall) || 0)));

  return {
    summaryMn: String(parsed.summaryMn ?? "").trim() || "Ярианы тайлан бэлэн болсонгүй.",
    overall,
    strengths: stringList(parsed.strengths, 3),
    improvements: stringList(parsed.improvements, 3),
    corrections: Array.isArray(parsed.corrections)
      ? (parsed.corrections as unknown[])
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const row = item as Record<string, unknown>;
            const original = String(row.original ?? "").trim();
            const corrected = String(row.corrected ?? "").trim();
            const explanationMn = String(row.explanationMn ?? "").trim();
            return original || corrected ? { original, corrected, explanationMn } : null;
          })
          .filter((item): item is { original: string; corrected: string; explanationMn: string } => item !== null)
          .slice(0, 4)
      : [],
    newWords: Array.isArray(parsed.newWords)
      ? (parsed.newWords as unknown[])
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const row = item as Record<string, unknown>;
            const word = String(row.word ?? "").trim();
            const translation = String(row.translation ?? "").trim();
            return word && translation ? { word, translation } : null;
          })
          .filter((item): item is { word: string; translation: string } => item !== null)
          .slice(0, 4)
      : [],
    nextSteps: stringList(parsed.nextSteps, 3),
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
- transcript: write what you hear, in ${spelling}. Always give your best guess of the words the learner said, even when the pronunciation is unclear, accented or has mistakes. Only return an empty transcript if the audio has no speech at all (silence or noise).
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

/** Богино бичлэгийг зөвхөн транскрипт болгон гаргана (AI ярилцлагын микрофон, NeMo байхгүй үеийн нөөц). */
export async function transcribeAudio(wav: Uint8Array, language = "ENGLISH"): Promise<string> {
  const ai = client();
  const target = language === "KOREAN" ? "Korean" : "English";
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: "audio/wav", data: Buffer.from(wav).toString("base64") } },
          {
            text: `Write the ${target} speech in this audio as {"transcript": "..."}. Best guess for unclear words. Use an empty transcript only if there is no speech.`,
          },
        ],
      },
    ],
    config: { responseMimeType: "application/json", temperature: 0.1 },
  });
  const parsed = parseJson(response.text ?? "");
  return String(parsed?.transcript ?? "").trim();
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
