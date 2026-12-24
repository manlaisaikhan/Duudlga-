import "server-only";

const KEY = process.env.AZURE_SPEECH_KEY;
const REGION = process.env.AZURE_SPEECH_REGION;

export const azureConfigured = Boolean(KEY && REGION);

export type AssessWord = {
  word: string;
  score: number;
  errorType: string;
  phonemes: { phoneme: string; score: number }[];
};

export type Assessment = {
  provider: "azure";
  transcript: string;
  overall: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  pronunciation: number;
  words: AssessWord[];
  phonemes: { phoneme: string; score: number }[];
  feedback: string[];
};

type AzurePhoneme = { Phoneme?: string; AccuracyScore?: number };
type AzureSyllable = { Syllable?: string; AccuracyScore?: number };
type AzureWord = {
  Word?: string;
  AccuracyScore?: number;
  ErrorType?: string;
  Phonemes?: AzurePhoneme[];
  Syllables?: AzureSyllable[];
};
type AzureNBest = {
  Display?: string;
  AccuracyScore?: number;
  FluencyScore?: number;
  CompletenessScore?: number;
  PronScore?: number;
  PronunciationAssessment?: {
    AccuracyScore?: number;
    FluencyScore?: number;
    CompletenessScore?: number;
    PronScore?: number;
  };
  Words?: AzureWord[];
};

/** Azure Speech Pronunciation Assessment — 16 kHz mono WAV шаардана. */
export async function assessWithAzure(wav: Uint8Array, referenceText: string): Promise<Assessment> {
  if (!KEY || !REGION) throw new Error("AZURE_NOT_CONFIGURED");

  const assessmentHeader = Buffer.from(
    JSON.stringify({
      ReferenceText: referenceText,
      GradingSystem: "HundredMark",
      Granularity: "Phoneme",
      EnableMiscue: true,
      PhonemeAlphabet: "IPA",
    }),
  ).toString("base64");

  const url = `https://${REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": KEY,
      "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
      "Pronunciation-Assessment": assessmentHeader,
      Accept: "application/json",
    },
    body: wav as unknown as BodyInit,
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    if (response.status === 401 || response.status === 403) {
      throw new Error("Azure key эсвэл region буруу байна.");
    }
    throw new Error(`Azure алдаа (${response.status}): ${detail.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    RecognitionStatus?: string;
    DisplayText?: string;
    NBest?: AzureNBest[];
  };

  if (data.RecognitionStatus && data.RecognitionStatus !== "Success") {
    throw new Error(
      data.RecognitionStatus === "NoMatch"
        ? "Яриа танигдсангүй. Микрофондоо ойрхон, чанга хэлээрэй."
        : `Azure таних алдаа: ${data.RecognitionStatus}`,
    );
  }

  const best = data.NBest?.[0];
  if (!best) throw new Error("Azure хариу хоосон байна.");

  const pa = best.PronunciationAssessment ?? {};
  const words: AssessWord[] = (best.Words ?? []).map((word) => ({
    word: word.Word ?? "",
    score: Math.round(word.AccuracyScore ?? 0),
    errorType: word.ErrorType ?? "None",
    phonemes: (word.Phonemes ?? []).map((p) => ({
      phoneme: p.Phoneme ?? "",
      score: Math.round(p.AccuracyScore ?? 0),
    })),
  }));

  const phonemes = words.flatMap((w) => w.phonemes);
  const transcript = best.Display ?? data.DisplayText ?? "";

  const accuracy = Math.round(pa.AccuracyScore ?? best.AccuracyScore ?? 0);
  const fluency = Math.round(pa.FluencyScore ?? best.FluencyScore ?? 0);
  const completeness = Math.round(pa.CompletenessScore ?? best.CompletenessScore ?? 0);
  const overall = Math.round(pa.PronScore ?? best.PronScore ?? 0);

  const feedback: string[] = [];
  const missed = words.filter((w) => w.errorType === "Omission");
  const inserted = words.filter((w) => w.errorType === "Insertion");
  const weakWords = words.filter((w) => w.errorType !== "Omission" && w.score < 60).slice(0, 5);
  const weakPhonemes = phonemes
    .filter((p) => p.score < 60)
    .slice(0, 5)
    .map((p) => p.phoneme)
    .filter(Boolean);

  if (missed.length) feedback.push(`Хэлэгдээгүй үг: ${missed.map((w) => w.word).join(", ")}.`);
  if (inserted.length) feedback.push(`Илүү үг нэмэгдсэн: ${inserted.map((w) => w.word).join(", ")}.`);
  if (weakWords.length) feedback.push(`Дуудлага сайжруулах үг: ${weakWords.map((w) => w.word).join(", ")}.`);
  if (weakPhonemes.length) feedback.push(`Тод хэлэх авиа: ${weakPhonemes.join(", ")}.`);
  if (fluency < 70) feedback.push("Жаахан удаан, жигд хэмнэлтэй хэлээрэй.");
  if (completeness < 90) feedback.push("Өгүүлбэрийг бүтнээр, эцэс хүртэл хэлээрэй.");
  if (!feedback.length) feedback.push("Бүх үг тод, зөв сонсогдлоо. Маш сайн!");

  return {
    provider: "azure",
    transcript,
    overall,
    accuracy,
    fluency,
    completeness,
    pronunciation: overall,
    words,
    phonemes,
    feedback,
  };
}
