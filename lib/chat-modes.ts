export type ChatMode = "DAILY" | "FREE_TALK" | "JOB_INTERVIEW" | "TRAVEL" | "BUSINESS" | "IELTS";

export type ChatModeInfo = {
  id: ChatMode;
  label: string;
  mn: string;
  desc: string;
  icon: string;
  examples: string[];
};

export const CHAT_MODES: ChatModeInfo[] = [
  {
    id: "DAILY",
    label: "Daily Conversation",
    mn: "Өдөр тутмын яриа",
    desc: "Өдрийн төлөвлөгөө, гэр бүл, хобби, мэдрэмж.",
    icon: "☀️",
    examples: ["Good morning! I want to talk about my day.", "What should I cook for dinner?", "I feel tired today."],
  },
  {
    id: "FREE_TALK",
    label: "Free Talk",
    mn: "Чөлөөт яриа",
    desc: "Өөрийн хүссэн сэдвээр чөлөөтэй ярилцах.",
    icon: "💬",
    examples: ["Let's talk about movies.", "I want to discuss my favorite hobby.", "What do you think about social media?"],
  },
  {
    id: "JOB_INTERVIEW",
    label: "Job Interview",
    mn: "Ажлын ярилцлага",
    desc: "Ярилцлагчийн асуултад хариулж дадлагажих.",
    icon: "💼",
    examples: ["I am ready for the interview.", "Tell me about yourself.", "I want to practice for a software job interview."],
  },
  {
    id: "TRAVEL",
    label: "Travel English",
    mn: "Аяллын англи хэл",
    desc: "Нисэх онгоцны буудал, зочид буудал, ресторан, зам асуух.",
    icon: "✈️",
    examples: ["I am at the airport check-in desk.", "I want to check in to my hotel.", "Can you help me order food?"],
  },
  {
    id: "BUSINESS",
    label: "Business English",
    mn: "Бизнесийн харилцаа",
    desc: "Уулзалт, имэйл, хэлэлцээр, танилцуулга.",
    icon: "📈",
    examples: ["Let's start the meeting.", "I want to negotiate a price.", "Help me introduce my company."],
  },
  {
    id: "IELTS",
    label: "IELTS Speaking",
    mn: "IELTS ярианы дадлага",
    desc: "Part 1, 2, 3-ийн хэв маягаар шалгуулагчийн асуултад хариулах.",
    icon: "🎯",
    examples: ["Let's start IELTS Speaking Part 1.", "Ask me a Part 2 cue card question.", "I want to practice Part 3 discussion."],
  },
];

export function chatModeInfo(mode: string | null | undefined): ChatModeInfo {
  return CHAT_MODES.find((m) => m.id === mode) ?? CHAT_MODES[0];
}

export function isChatMode(value: unknown): value is ChatMode {
  return typeof value === "string" && CHAT_MODES.some((m) => m.id === value);
}

export type ChatReportCorrection = { original: string; corrected: string; explanationMn: string };
export type ChatReportWord = { word: string; translation: string };

export type ChatReport = {
  summaryMn: string;
  overall: number;
  strengths: string[];
  improvements: string[];
  corrections: ChatReportCorrection[];
  newWords: ChatReportWord[];
  nextSteps: string[];
  createdAt: string;
};
