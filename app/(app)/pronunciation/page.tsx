import { requireOnboardedUser } from "@/lib/session";
import { getPronunciationBank } from "@/lib/pronunciation-bank";
import PronunciationChecker from "@/components/pronunciation/PronunciationChecker";

export const metadata = { title: "Дуудлага шалгах · Duudlga" };
export const dynamic = "force-dynamic";

export default async function PronunciationPage({
  searchParams,
}: {
  searchParams: Promise<{ text?: string; mode?: string }>;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const initialText = (params.text ?? "").slice(0, 300);
  const initialMode: "word" | "sentence" =
    params.mode === "sentence" || /\s/.test(initialText.trim()) ? "sentence" : "word";
  const bank = await getPronunciationBank(user.id, user.level ?? "A1", user.language ?? "ENGLISH");

  return (
    <PronunciationChecker
      initialText={initialText}
      initialMode={initialMode}
      language={user.language ?? "ENGLISH"}
      bank={bank}
    />
  );
}
