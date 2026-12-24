import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { assessWithAzure, azureConfigured } from "@/lib/azure";
import { checkSpeech, geminiConfigured } from "@/lib/gemini";
import { nemoConfigured, transcribeWithNemo } from "@/lib/nemo";
import { savePracticeResult } from "@/lib/practice-save";
import { analyze } from "@/lib/scoring";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Azure тохируулагдсан эсэхийг клиентод хэлнэ. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });
  return NextResponse.json({ azure: azureConfigured, gemini: geminiConfigured, nemo: nemoConfigured });
}

function label(score: number) {
  if (score >= 90) return "Маш сайн";
  if (score >= 75) return "Сайн";
  if (score >= 60) return "Дунд";
  return "Дахин оролдоно уу";
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Нэвтрэх шаардлагатай." }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { language: true } });
  const language = user?.language ?? "ENGLISH";

  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const audio = form.get("audio");
      const text = String(form.get("text") ?? "").trim();
      const kind = form.get("kind") === "word" ? "word" : "sentence";
      const elementId = String(form.get("id") ?? "") || null;

      if (!(audio instanceof File)) return NextResponse.json({ error: "Аудио файл ирээгүй." }, { status: 400 });
      if (!text) return NextResponse.json({ error: "Зорисон текст хоосон." }, { status: 400 });
      if (audio.size < 2000) return NextResponse.json({ error: "Бичлэг хэт богино байна. Дахин хэлээрэй." }, { status: 400 });
      if (audio.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Бичлэг хэт том байна (8MB хязгаар)." }, { status: 400 });

      const wav = new Uint8Array(await audio.arrayBuffer());
      // 16 kHz mono 16-bit WAV: 32000 bytes per second.
      const wavDurationMs = Math.max(0, Math.round(((wav.byteLength - 44) / 32000) * 1000));

      if (azureConfigured && language === "ENGLISH") {
        const result = await assessWithAzure(wav, text);

        const saved = await savePracticeResult({
          userId,
          kind,
          elementId,
          text,
          transcript: result.transcript,
          overall: result.overall,
          accuracy: result.accuracy,
          fluency: result.fluency,
          completeness: result.completeness,
          pronunciation: result.pronunciation,
          words: result.words,
          phonemes: result.phonemes,
          feedback: result.feedback,
          provider: result.provider,
          durationMs: wavDurationMs,
        });

        return NextResponse.json({ result: { ...result, label: label(result.overall) }, saved });
      }

      let nemoError: string | null = null;
      if (nemoConfigured) {
        try {
          // NVIDIA NeMo ASR: бичлэгийг сонсоод, оноог өөрсдийн харьцуулалтаар гаргана.
          const heard = await transcribeWithNemo(wav, language);
          const analysis = analyze(text, heard.text, wavDurationMs);

          const saved = await savePracticeResult({
            userId,
            kind,
            elementId,
            text,
            transcript: analysis.heard,
            overall: analysis.overall,
            accuracy: analysis.accuracy,
            fluency: analysis.fluency,
            completeness: analysis.completeness,
            pronunciation: analysis.pronunciation,
            words: analysis.words,
            phonemes: [],
            feedback: analysis.feedback,
            provider: "nemo",
            durationMs: wavDurationMs,
          });

          return NextResponse.json({
            result: {
              provider: "nemo",
              transcript: analysis.heard,
              overall: analysis.overall,
              accuracy: analysis.accuracy,
              fluency: analysis.fluency,
              completeness: analysis.completeness,
              pronunciation: analysis.pronunciation,
              words: analysis.words,
              phonemes: [],
              feedback: analysis.feedback,
              label: analysis.label,
            },
            saved,
          });
        } catch (error) {
          nemoError = error instanceof Error ? error.message : "NeMo алдаа";
        }
      }

      if (!geminiConfigured) {
        return NextResponse.json(
          {
            error:
              nemoError && nemoError !== "NEMO_LANGUAGE_UNAVAILABLE" && nemoError !== "NEMO_EMPTY"
                ? nemoError
                : "Аудио үнэлгээ тохируулагдаагүй байна. GEMINI_API_KEY (эсвэл AZURE_SPEECH_KEY + AZURE_SPEECH_REGION, NEMO_API_URL) оруулна уу.",
          },
          { status: 503 },
        );
      }

      // Gemini бичлэгийг сонсоод, оноог өөрсдийн харьцуулалтаар гаргана.
      const heard = await checkSpeech(wav, text, language);
      if (!heard.transcript) {
        return NextResponse.json(
          { error: "Бичлэгээс үг сонсогдсонгүй. Микрофондоо ойрхон, чанга хэлээрэй." },
          { status: 400 },
        );
      }

      const analysis = analyze(text, heard.transcript);
      const feedback = [...heard.feedback, ...analysis.feedback].slice(0, 4);

      const saved = await savePracticeResult({
        userId,
        kind,
        elementId,
        text,
        transcript: analysis.heard,
        overall: analysis.overall,
        accuracy: analysis.accuracy,
        fluency: analysis.fluency,
        completeness: analysis.completeness,
        pronunciation: analysis.pronunciation,
        words: analysis.words,
        phonemes: [],
        feedback,
        provider: "gemini-audio",
        durationMs: wavDurationMs,
      });

      return NextResponse.json({
        result: {
          provider: "gemini-audio",
          transcript: analysis.heard,
          overall: analysis.overall,
          accuracy: analysis.accuracy,
          fluency: analysis.fluency,
          completeness: analysis.completeness,
          pronunciation: analysis.pronunciation,
          words: analysis.words,
          phonemes: [],
          feedback,
          label: analysis.label,
        },
        saved,
      });
    }

    // Azure байхгүй үед хөтчийн танилтын үр дүнгээр бодит оноо гаргана.
    const body = (await request.json()) as {
      text?: string;
      transcript?: string;
      kind?: string;
      id?: string | null;
      durationMs?: number;
    };

    const text = (body.text ?? "").trim();
    const transcript = (body.transcript ?? "").trim();
    if (!text) return NextResponse.json({ error: "Зорисон текст хоосон." }, { status: 400 });
    if (!transcript) {
      return NextResponse.json(
        { error: "Юу ч сонсогдсонгүй. Микрофоны зөвшөөрлийг шалгаад дахин хэлээрэй." },
        { status: 400 },
      );
    }

    const analysis = analyze(text, transcript, Number(body.durationMs ?? 0));
    const kind = body.kind === "word" ? "word" : "sentence";

    const saved = await savePracticeResult({
      userId,
      kind,
      elementId: body.id ?? null,
      text,
      transcript: analysis.heard,
      overall: analysis.overall,
      accuracy: analysis.accuracy,
      fluency: analysis.fluency,
      completeness: analysis.completeness,
      pronunciation: analysis.pronunciation,
      words: analysis.words,
      phonemes: [],
      feedback: analysis.feedback,
      provider: "webspeech",
      durationMs: Number(body.durationMs ?? 0) || null,
    });

    return NextResponse.json({
      result: {
        provider: "webspeech",
        transcript: analysis.heard,
        overall: analysis.overall,
        accuracy: analysis.accuracy,
        fluency: analysis.fluency,
        completeness: analysis.completeness,
        pronunciation: analysis.pronunciation,
        words: analysis.words,
        phonemes: [],
        feedback: analysis.feedback,
        label: analysis.label,
      },
      saved,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Үл мэдэгдэх алдаа";
    const status = message === "AZURE_NOT_CONFIGURED" ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
