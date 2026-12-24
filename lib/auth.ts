import { auth as clerkAuth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export const clerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
);

/**
 * NextAuth-compatible shim: returns `{ user }` or null, so existing call sites
 * (`session?.user?.id`) keep working after the Clerk migration.
 */
export async function auth() {
  const { userId } = await clerkAuth();
  if (!userId) return null;

  let user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    const cu = await currentUser();
    const name =
      cu?.fullName?.trim() ||
      [cu?.firstName, cu?.lastName].filter(Boolean).join(" ").trim() ||
      cu?.username ||
      null;
    const email = cu?.emailAddresses?.[0]?.emailAddress ?? null;
    const image = cu?.imageUrl ?? null;

    user = await prisma.user.create({
      data: { id: userId, name, email, image },
    });
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      level: user.level,
      language: user.language,
      xp: user.xp,
    },
  };
}

// Kept for backward compatibility with imports that only check configuration.
export const googleConfigured = clerkConfigured;