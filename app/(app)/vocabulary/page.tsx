import { requireOnboardedUser } from "@/lib/session";
import { getVocabularyForUser } from "@/lib/vocabulary";
import VocabularyBrowser from "@/components/vocabulary/VocabularyBrowser";

export const metadata = { title: "Үгийн сан · Duudlga" };
export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const user = await requireOnboardedUser();
  const items = await getVocabularyForUser(user.id, user.language);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-3xl font-black">Үгийн сан</h1>
        <p className="mt-1 text-sm text-slate-400">
          Сонгосон хэл, түвшний үгс, дуудлага/романжуулалт, орчуулга, жишээ өгүүлбэр. Оноо, дуртай, сурсан төлөвийг таны
          бүртгэлд хадгална.
        </p>
      </header>

      {items.length ? (
        <VocabularyBrowser items={items} />
      ) : (
        <div className="card p-8 text-center">
          <p className="text-slate-300">Үгийн сан хоосон байна.</p>
          <p className="mt-2 text-sm text-slate-500">
            Терминалд <code>npm run db:seed</code> ажиллуулж үгсээ оруулна уу.
          </p>
        </div>
      )}
    </div>
  );
}
