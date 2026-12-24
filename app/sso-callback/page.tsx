"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

export default function SSOCallbackPage() {
  const router = useRouter();

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card p-8 text-center">
        <span
          aria-hidden
          className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-[#6ec1ff]"
        />
        <p className="mt-4 text-sm text-slate-300">Нэвтрэлтийг гүйцээж байна…</p>
      </div>
      <HandleSSOCallback
        navigateToApp={({ session, decorateUrl }) => {
          const destination = decorateUrl(session?.currentTask ? "/onboarding" : "/dashboard");
          if (destination.startsWith("http")) {
            window.location.href = destination;
            return;
          }
          router.replace(destination);
        }}
        navigateToSignIn={() => router.replace("/login")}
        navigateToSignUp={() => router.replace("/login")}
      />
    </main>
  );
}
