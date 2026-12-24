export type WordStatus = "correct" | "close" | "wrong" | "missing";

export type WordResult = {
  word: string;
  heard?: string;
  status: WordStatus;
  score: number;
};

export type Analysis = {
  overall: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  pronunciation: number;
  label: string;
  words: WordResult[];
  feedback: string[];
  heard: string;
};

function normalize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = row;
  }
  return prev[b.length];
}

export function similarity(a: string, b: string): number {
  if (!a && !b) return 1;
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1;
  return Math.max(0, 1 - levenshtein(a, b) / max);
}

function label(score: number): string {
  if (score >= 90) return "Маш сайн";
  if (score >= 75) return "Сайн";
  if (score >= 60) return "Дунд";
  return "Дахин оролдоно уу";
}

/**
 * Хэлсэн үгийг зорисон үгтэй харьцуулж оноо гаргана.
 * Энэ нь хөтчийн таних систем дээр суурилсан ойролцоо үнэлгээ.
 */
export function analyze(target: string, transcript: string, durationMs = 0): Analysis {
  const t = normalize(target);
  const h = normalize(transcript);
  const empty = h.length === 0;

  // Needleman–Wunsch alignment
  const n = t.length;
  const m = h.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i++) dp[i][0] = i;
  for (let j = 1; j <= m; j++) dp[0][j] = j;
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      cost[i][j] = 1 - similarity(t[i - 1], h[j - 1]);
      dp[i][j] = Math.min(dp[i - 1][j - 1] + cost[i][j], dp[i - 1][j] + 1, dp[i][j - 1] + 0.8);
    }
  }

  const words: WordResult[] = [];
  let pairSum = 0;
  let pairs = 0;
  let exact = 0;

  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && Math.abs(dp[i][j] - (dp[i - 1][j - 1] + cost[i][j])) < 1e-9) {
      const sim = similarity(t[i - 1], h[j - 1]);
      const status: WordStatus = sim === 1 ? "correct" : sim >= 0.6 ? "close" : "wrong";
      if (status === "correct") exact++;
      pairSum += sim;
      pairs++;
      words.unshift({ word: t[i - 1], heard: h[j - 1], status, score: Math.round(sim * 100) });
      i--;
      j--;
    } else if (i > 0) {
      words.unshift({ word: t[i - 1], status: "missing", score: 0 });
      i--;
    } else {
      j--;
    }
  }

  const accuracy = n ? (exact / n) * 100 : 0;
  const completeness = n ? ((n - words.filter((w) => w.status === "missing").length) / n) * 100 : 0;
  const pronunciation = n ? (pairSum / n) * 100 : 0;

  let fluency = 0;
  if (empty) {
    fluency = 0;
  } else if (durationMs > 500) {
    const wpm = m / (durationMs / 60000);
    if (wpm >= 70 && wpm <= 180) fluency = 100;
    else if (wpm < 70) fluency = Math.max(30, 100 - (70 - wpm) * 1.4);
    else fluency = Math.max(40, 100 - (wpm - 180) * 0.8);
  } else {
    fluency = 80;
  }

  const overall = empty
    ? 0
    : Math.round(0.45 * pronunciation + 0.25 * accuracy + 0.15 * completeness + 0.15 * fluency);

  const feedback: string[] = [];
  if (empty) {
    feedback.push("Микрофонд юу ч сонсогдсонгүй. Микрофоны зөвшөөрлийг шалгаад, чанга хэлээрэй.");
  } else {
    const bad = words.filter((w) => w.status === "wrong" || w.status === "missing");
    const close = words.filter((w) => w.status === "close");
    if (close.length) {
      feedback.push(`Бараг зөв: ${close.map((w) => w.word).join(", ")}. Авиаг арай тод хэлээрэй.`);
    }
    if (bad.length) {
      feedback.push(
        `Анхаарах үг: ${bad.map((w) => (w.heard ? `${w.word} → "${w.heard}"` : w.word)).join(", ")}.`,
      );
    }
    if (completeness < 85) feedback.push("Зарим хэсэг сонсогдсонгүй. Үгийг бүтнээр, арай удаан хэлээрэй.");
    if (accuracy === 100) feedback.push("Бүх үг зөв танигдлаа. Маш сайн!");
    if (overall < 60) feedback.push("Эхлээд зөв дуудлагыг сонсоод, дараа нь давтаж хэлээрэй.");
  }

  return {
    overall,
    accuracy: Math.round(accuracy),
    fluency: Math.round(fluency),
    completeness: Math.round(completeness),
    pronunciation: Math.round(pronunciation),
    label: label(overall),
    words,
    feedback,
    heard: h.join(" "),
  };
}
