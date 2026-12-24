import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="card max-w-md space-y-4 p-8 text-center">
        <p className="text-6xl font-black text-[var(--accent)]">404</p>
        <h1 className="text-2xl font-black">Хуудас олдсонгүй</h1>
        <p className="text-sm text-[var(--ink-muted)]">Таны хайсан хуудас байхгүй эсвэл шилжсэн байна.</p>
        <Link href="/dashboard" className="btn btn-primary !px-5 !py-2.5 text-sm">
          Хяналт руу буцах
        </Link>
      </div>
    </main>
  );
}
