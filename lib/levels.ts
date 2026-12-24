export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type LevelInfo = {
  id: CefrLevel;
  name: string;
  title: string;
  desc: string;
  gradient: string;
};

export const CEFR_LEVELS: LevelInfo[] = [
  {
    id: "A1",
    name: "A1",
    title: "Beginner",
    desc: "Энгийн үг, мэндчилгээ, өдөр тутмын богино өгүүлбэр.",
    gradient: "from-sky-400 to-cyan-300",
  },
  {
    id: "A2",
    name: "A2",
    title: "Elementary",
    desc: "Танил сэдвээр богино яриа, энгийн асуулт хариулт.",
    gradient: "from-teal-400 to-emerald-300",
  },
  {
    id: "B1",
    name: "B1",
    title: "Intermediate",
    desc: "Өдөр тутмын яриа, санал бодлоо тайлбарлах.",
    gradient: "from-indigo-400 to-blue-300",
  },
  {
    id: "B2",
    name: "B2",
    title: "Upper Intermediate",
    desc: "Нарийн сэдэв, мэргэжлийн яриа, чөлөөт хэлэлцүүлэг.",
    gradient: "from-violet-400 to-purple-300",
  },
  {
    id: "C1",
    name: "C1",
    title: "Advanced",
    desc: "Академик хэл, илтгэл, нарийн утгын ялгаа.",
    gradient: "from-fuchsia-400 to-pink-300",
  },
  {
    id: "C2",
    name: "C2",
    title: "Proficient",
    desc: "Төрөлх хэлтэй ойролцоо түвшин, ховор үг, хэллэг.",
    gradient: "from-rose-400 to-orange-300",
  },
];

export function levelInfo(level: CefrLevel | null | undefined): LevelInfo | null {
  if (!level) return null;
  return CEFR_LEVELS.find((l) => l.id === level) ?? null;
}
