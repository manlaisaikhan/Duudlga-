export type Level = "beginner" | "intermediate" | "advanced" | "custom";
export type Category = "daily" | "academic" | "business" | "conversation";

export type Word = {
  id: string;
  text: string;
  ipa: string;
  mn: string;
  example: string;
  level: Exclude<Level, "custom">;
  category: Category;
  tip?: string;
};
