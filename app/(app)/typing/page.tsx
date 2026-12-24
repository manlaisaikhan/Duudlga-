import { requireOnboardedUser } from "@/lib/session";
import { getTypingItems } from "@/lib/typing";
import TypingStudio from "@/components/typing/TypingStudio";

export const metadata = { title: "Бичих дасгал · Duudlga" };
export const dynamic = "force-dynamic";

export default async function TypingPage() {
  const user = await requireOnboardedUser();
  const data = await getTypingItems(user.id);

  return (
    <TypingStudio
      words={data.words}
      sentences={data.sentences}
      language={data.language}
      level={data.level}
    />
  );
}
