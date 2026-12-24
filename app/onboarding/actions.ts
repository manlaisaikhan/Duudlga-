"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/levels";

export async function saveLevel(formData: FormData) {
  const user = await requireUser();
  const raw = String(formData.get("level") ?? "");
  const level = CEFR_LEVELS.find((l) => l.id === raw)?.id;

  if (!level) {
    redirect("/onboarding?error=1");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { level: level as CefrLevel },
  });

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
