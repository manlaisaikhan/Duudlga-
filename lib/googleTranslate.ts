import "server-only";

import https from "node:https";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/** GOOGLE_TRANSLATE_IP тохируулсан үед тухайн IP-г translate.google.com-ийн Host/SNI-тэй холбоно. */
function requestViaIp(ip: string, path: string, accept: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: ip,
        servername: "translate.google.com",
        port: 443,
        path,
        method: "GET",
        timeout: 12000,
        headers: { Host: "translate.google.com", "User-Agent": UA, Accept: accept },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on("end", () => {
          const body = Buffer.concat(chunks);
          const status = res.statusCode ?? 0;
          if (status >= 200 && status < 300 && body.length) resolve(body);
          else reject(new Error(`Google Translate алдаа (${status})`));
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("Google Translate хугацаа хэтэрлээ.")));
    req.on("error", reject);
    req.end();
  });
}

async function googleGet(host: string, path: string, accept: string, allowIp: boolean): Promise<Buffer> {
  const ip = process.env.GOOGLE_TRANSLATE_IP?.trim();
  if (allowIp && ip) return requestViaIp(ip, path, accept);
  const response = await fetch(`https://${host}${path}`, {
    headers: { "User-Agent": UA, Accept: accept },
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Google Translate алдаа (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

/** Google TTS нэг хүсэлтэд ~200 тэмдэгт хүлээж авдаг тул өгүүлбэрээр хуваана. */
export function chunkForTts(text: string, max = 170): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];

  const sentences = clean.split(/(?<=[.!?。！？])\s+/);
  const chunks: string[] = [];
  let current = "";

  const pushWords = (sentence: string) => {
    for (const word of sentence.split(/\s+/)) {
      if (!word) continue;
      if (word.length > max) {
        if (current) chunks.push(current);
        current = "";
        for (let i = 0; i < word.length; i += max) {
          const piece = word.slice(i, i + max);
          if (piece.length === max) chunks.push(piece);
          else current = piece;
        }
        continue;
      }
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > max) {
        if (current) chunks.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
  };

  for (const sentence of sentences) {
    if (sentence.length > max) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      pushWords(sentence);
    } else {
      const candidate = current ? `${current} ${sentence}` : sentence;
      if (candidate.length > max) {
        if (current) chunks.push(current);
        current = sentence;
      } else {
        current = candidate;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.filter(Boolean);
}

/** Google Translate эмэгтэй/эрэгтэй хоолой (translate_tts) — англи, солонгос аль алинд ажиллана. */
export async function synthesizeGoogleSpeech(text: string, lang = "en", slow = false): Promise<Buffer> {
  const chunks = chunkForTts(text);
  if (!chunks.length) throw new Error("Текст хоосон байна.");

  const parts: Buffer[] = [];
  for (const chunk of chunks) {
    const params = new URLSearchParams({
      ie: "UTF-8",
      client: "tw-ob",
      tl: lang,
      q: chunk,
      ...(slow ? { ttsspeed: "0.24" } : {}),
    });
    const audio = await googleGet("translate.google.com", `/translate_tts?${params.toString()}`, "audio/mpeg,*/*", true);
    parts.push(audio);
  }
  return Buffer.concat(parts);
}

/** Google Translate-ийн албан бус үнэгүй endpoint — Gemini болих үед нөөц орчуулга. */
export async function translateWithGoogle(text: string, target = "mn", source = "auto"): Promise<string> {
  const params = new URLSearchParams({ client: "gtx", sl: source, tl: target, dt: "t", q: text });
  const path = `/translate_a/single?${params.toString()}`;

  let raw: Buffer;
  try {
    raw = await googleGet("translate.googleapis.com", path, "application/json", false);
  } catch (error) {
    if (process.env.GOOGLE_TRANSLATE_IP?.trim()) {
      raw = await googleGet("translate.google.com", path, "application/json", true);
    } else {
      throw error;
    }
  }

  const data = JSON.parse(raw.toString("utf8")) as unknown[];
  const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
  const translation = segments
    .map((segment) => (Array.isArray(segment) ? String(segment[0] ?? "") : ""))
    .join("")
    .trim();
  if (!translation) throw new Error("Google Translate хоосон хариу өглөө.");
  return translation;
}
