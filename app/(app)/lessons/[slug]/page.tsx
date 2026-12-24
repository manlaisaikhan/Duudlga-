import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOnboardedUser } from "@/lib/session";
import { getLessonDetail } from "@/lib/lessons";
import LessonPlayer from "@/components/lessons/LessonPlayer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `Хичээл · ${slug} · Duudlga` };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireOnboardedUser();
  const { slug } = await params;
  const lesson = await getLessonDetail(user.id, slug);
  if (!lesson) notFound();

  if (lesson.locked) {
    return (
      <div className="card mx-auto max-w-2xl space-y-4 p-8 text-center">
        <div className="text-4xl">🔒</div>
        <h1 className="text-2xl font-black">Хичээл түгжигдсэн байна</h1>
        <p className="text-sm text-[var(--ink-muted)]">
          «{lesson.title}» хичээлийг нээхийн тулд энэ түвшний өмнөх хичээлүүдээ дуусгана уу.
        </p>
        <Link href="/lessons" className="btn btn-primary !px-5 !py-2.5 text-sm">
          Хичээлүүд рүү буцах
        </Link>
      </div>
    );
  }

  return <LessonPlayer lesson={lesson} language={user.language} />;
}
