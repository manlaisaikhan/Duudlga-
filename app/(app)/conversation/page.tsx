import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { getConversations, getConversation } from "@/lib/conversations";
import { geminiConfigured } from "@/lib/gemini";
import ChatPanel from "@/components/chat/ChatPanel";

export const metadata = { title: "AI ярилцлага · Duudlga" };
export const dynamic = "force-dynamic";

export default async function ConversationPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const [conversations, active] = await Promise.all([
    getConversations(user.id),
    params.c ? getConversation(user.id, params.c) : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">AI Speaking Partner</h1>
          <p className="mt-1 text-sm text-slate-400">
            Англиар ярилцаж, алдаагаа шууд засуулж, монгол тайлбар авна. Бүх яриа хадгалагдана.
          </p>
        </div>
        <Link href="/conversation" className="btn btn-ghost !px-4 !py-2 text-sm">
          + Шинэ ярилцлага
        </Link>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
        <ChatPanel
          conversationId={active?.id ?? null}
          topic={active?.topic ?? null}
          level={active?.level ?? user.level ?? "A1"}
          initialMessages={active?.messages ?? []}
          geminiConfigured={geminiConfigured}
          language={user.language ?? "ENGLISH"}
        />

        <aside className="card h-fit space-y-2 p-4">
          <h2 className="text-sm font-semibold text-slate-300">Сүүлийн ярилцлагууд</h2>
          {conversations.length ? (
            <ul className="space-y-1">
              {conversations.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/conversation?c=${item.id}`}
                    className={`block rounded-lg px-3 py-2 text-sm transition ${
                      active?.id === item.id ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5"
                    }`}
                  >
                    <span className="line-clamp-1">{item.title}</span>
                    <span className="text-xs text-slate-500">
                      {item.level} · {item.count} мессеж
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Одоогоор ярилцлага байхгүй.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
