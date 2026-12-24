export type Language = "ENGLISH" | "KOREAN";

export type LanguageInfo = {
  id: Language;
  name: string;
  native: string;
  flag: string;
  speechLang: string;
  desc: string;
  levelNames: Record<"A1" | "A2" | "B1" | "B2" | "C1" | "C2", string>;
};

export const LANGUAGES: LanguageInfo[] = [
  {
    id: "ENGLISH",
    name: "Англи",
    native: "English",
    flag: "🇬🇧",
    speechLang: "en-US",
    desc: "Дуудлага, үг, өгүүлбэр, ярилцлага.",
    levelNames: { A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper Intermediate", C1: "Advanced", C2: "Proficient" },
  },
  {
    id: "KOREAN",
    name: "Солонгос",
    native: "한국어",
    flag: "🇰🇷",
    speechLang: "ko-KR",
    desc: "Хангыль бичиг, үг, өгүүлбэр, 띄어쓰기 дасгал.",
    levelNames: { A1: "입문 · Анхан", A2: "초급 · Суурь", B1: "중급 · Дунд", B2: "중상급 · Дээд дунд", C1: "고급 · Ахисан", C2: "최상급 · Эзэмшсэн" },
  },
];

export function languageInfo(language: Language | null | undefined): LanguageInfo {
  return LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0];
}

export function speechLang(language: Language | null | undefined): string {
  return languageInfo(language).speechLang;
}

export function isLanguage(value: unknown): value is Language {
  return value === "ENGLISH" || value === "KOREAN";
}
