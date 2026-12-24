import { requireOnboardedUser } from "@/lib/session";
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
  const initialMode = params.mode === "sentence" ? "sentence" : "word";
  const initialText = (params.text ?? "").slice(0, 300);

  return (
    <PronunciationChecker
      initialText={initialText}
      initialMode={initialMode}
      language={user.language ?? "ENGLISH"}
    />
  );
}
