import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { getPracticeItems } from "@/lib/practice";
import PracticeStudio from "@/components/practice/PracticeStudio";

export const metadata = { title: "Дасгал · Duudlga" };
export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const user = await requireOnboardedUser();
  const data = await getPracticeItems(user.id);

  return (
    <div className="space-y-4">
      {!data.sentences.length && !data.words.length ? (
        <div className="card mx-auto max-w-3xl p-8 text-center">
          <p className="text-slate-300">Энэ түвшинд дасгалын материал олдсонгүй.</p>
          <Link href="/vocabulary" className="btn btn-primary mt-4 !px-4 !py-2 text-sm">
            Үгийн сан руу
          </Link>
        </div>
      ) : (
        <PracticeStudio
          sentences={data.sentences}
          words={data.words}
          level={data.level}
          language={data.language}
        />
      )}
    </div>
  );
}
