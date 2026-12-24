import { requireOnboardedUser } from "@/lib/session";
import { getVocabularyForUser } from "@/lib/vocabulary";
import { getPersonalWords } from "@/lib/personal-words";
import VocabularyBrowser from "@/components/vocabulary/VocabularyBrowser";
import PersonalWords from "@/components/vocabulary/PersonalWords";

export const metadata = { title: "Үгийн сан · Duudlga" };
export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const user = await requireOnboardedUser();
  const [items, personal] = await Promise.all([
    getVocabularyForUser(user.id, user.language),
    getPersonalWords(user.id),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <h1 className="text-3xl font-black sm:text-4xl">Үгийн сан</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Сонгосон хэл, түвшний үгс, дуудлага/романжуулалт, орчуулга, жишээ өгүүлбэр. Оноо, дуртай, сурсан төлөвийг таны
          бүртгэлд хадгална.
        </p>
      </header>

      <PersonalWords items={personal} />

      <section className="space-y-4">
        <div>
          <span className="chip bg-white/5 text-[var(--ink-muted)]">📚 Түвшний үгс</span>
          <h2 className="mt-2 text-2xl font-black">Бэлэн үгийн сан</h2>
        </div>
        {items.length ? (
          <VocabularyBrowser items={items} />
        ) : (
          <div className="card p-8 text-center">
            <p className="text-[var(--ink-muted)]">Үгийн сан хоосон байна.</p>
            <p className="mt-2 text-sm text-[var(--ink-subtle)]">
              Терминалд <code>npm run db:seed</code> ажиллуулж үгсээ оруулна уу.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
