import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { getConversations, getConversation } from "@/lib/conversations";
import { geminiConfigured } from "@/lib/gemini";
import { chatModeInfo } from "@/lib/chat-modes";
import ChatPanel from "@/components/chat/ChatPanel";

export const metadata = { title: "AI Speaking Partner · Duudlga" };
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
  const activeMode = chatModeInfo(active?.mode);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="chip mb-2 bg-[var(--accent)]/15 text-[var(--accent)]">🎙 Voice Speaking Partner</span>
          <h1 className="text-3xl font-black sm:text-4xl">AI багштай ярилцах</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ink-muted)]">
            Микрофоноор ярь, AI дуугаар хариулна. Алдааг засаж, монголоор тайлбарлаад, шинэ үгсийг үгийн санд шууд
            хадгална. Ярианы төгсгөлд алдааны тайлан авна.
          </p>
        </div>
        <Link href="/conversation" className="btn btn-ghost !px-4 !py-2 text-sm">
          + Шинэ ярилцлага
        </Link>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_250px]">
        <ChatPanel
          key={active?.id ?? "new"}
          conversationId={active?.id ?? null}
          mode={active?.mode ?? "DAILY"}
          topic={active?.topic ?? null}
          level={active?.level ?? user.level ?? "A1"}
          initialMessages={active?.messages ?? []}
          initialReport={active?.report ?? null}
          geminiConfigured={geminiConfigured}
          language={user.language ?? "ENGLISH"}
        />

        <aside className="card h-fit space-y-2 p-4">
          <h2 className="text-sm font-semibold text-[var(--ink)]">Сүүлийн ярилцлагууд</h2>
          {active ? (
            <p className="text-xs text-[var(--ink-subtle)]">
              {activeMode.icon} {activeMode.mn}
            </p>
          ) : null}
          {conversations.length ? (
            <ul className="space-y-1">
              {conversations.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/conversation?c=${item.id}`}
                    className={`block rounded-lg px-3 py-2 text-sm transition ${
                      active?.id === item.id ? "bg-white/10 font-semibold text-[var(--ink)]" : "text-[var(--ink-muted)] hover:bg-white/5"
                    }`}
                  >
                    <span className="line-clamp-1">{item.title}</span>
                    <span className="text-xs text-[var(--ink-subtle)]">
                      {chatModeInfo(item.mode).mn} · {item.level} · {item.count} мессеж{item.hasReport ? " · 📋" : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--ink-subtle)]">Одоогоор ярилцлага байхгүй.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
