"use client";

import { useEffect } from "react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="card mx-auto max-w-xl space-y-4 p-8 text-center">
      <div className="text-4xl">⚠️</div>
      <h1 className="text-2xl font-black">Хуудас ачаалж чадсангүй</h1>
      <p className="text-sm text-[var(--ink-muted)]">
        Түр зуурын алдаа гарлаа. Дахин оролдоно уу. Алдаа давтагдвал сүлжээ эсвэл өгөгдлийн сангийн холболтыг шалгана уу.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className="btn btn-primary !px-5 !py-2.5 text-sm">
          Дахин оролдох
        </button>
        <a href="/dashboard" className="btn btn-ghost !px-5 !py-2.5 text-sm">
          Хяналт руу
        </a>
      </div>
    </div>
  );
}
