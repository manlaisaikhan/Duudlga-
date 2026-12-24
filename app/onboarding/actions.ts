"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/levels";
import { isLanguage, type Language } from "@/lib/languages";

export async function saveLevel(formData: FormData) {
  const user = await requireUser();
  const raw = String(formData.get("level") ?? "");
  const level = CEFR_LEVELS.find((l) => l.id === raw)?.id;
  const rawLanguage = String(formData.get("language") ?? "");
  const language: Language = isLanguage(rawLanguage) ? rawLanguage : (user.language ?? "ENGLISH");

  if (!level) {
    redirect("/onboarding?error=1");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { level: level as CefrLevel, language },
  });

  revalidatePath("/dashboard");
  revalidatePath("/vocabulary");
  revalidatePath("/practice");
  revalidatePath("/typing");
  redirect("/dashboard");
}
