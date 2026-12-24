export type LessonExercise =
  | {
      kind: "vocab";
      prompt: string;
      translation: string;
      choices: string[];
      answer: number;
      example?: string;
      exampleMn?: string;
    }
  | {
      kind: "listening";
      audio: string;
      question: string;
      choices: string[];
      answer: number;
      translation: string;
    }
  | {
      kind: "grammar";
      sentence: string;
      choices: string[];
      answer: number;
      explanationMn: string;
    }
  | {
      kind: "order";
      words: string[];
      answer: string;
      translation: string;
    }
  | {
      kind: "speaking";
      text: string;
      translation: string;
      tip?: string;
    }
  | {
      kind: "pronunciation";
      text: string;
      translation?: string;
    };

export type LessonSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: string;
  type: string;
  order: number;
  xp: number;
  locked: boolean;
  completed: boolean;
  bestScore: number;
};

export const LESSON_TYPE_INFO: Record<string, { label: string; icon: string }> = {
  VOCABULARY: { label: "Үгийн сан", icon: "📚" },
  PRONUNCIATION: { label: "Дуудлага", icon: "🗣" },
  LISTENING: { label: "Сонсгол", icon: "🎧" },
  SPEAKING: { label: "Яриа", icon: "🎙" },
  GRAMMAR: { label: "Дүрэм", icon: "📐" },
  DAILY_CONVERSATION: { label: "Өдөр тутмын яриа", icon: "☕" },
};
