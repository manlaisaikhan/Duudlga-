import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Language } from "@/lib/languages";

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | null;
  language: Language;
  xp: number;
};

/** Нэвтэрсэн хэрэглэгчийг буцаана. Нэвтрээгүй бол /login руу шилжүүлнэ. */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user as SessionUser;
}

/** Нэвтэрсэн бөгөөд түвшин сонгосон хэрэглэгчийг буцаана. */
export async function requireOnboardedUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.level) redirect("/onboarding");
  return user;
}
