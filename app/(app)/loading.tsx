export default function AppLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6" aria-label="Ачаалж байна">
      <div className="space-y-2">
        <div className="h-5 w-32 rounded-full bg-white/10" />
        <div className="h-9 w-72 max-w-full rounded-xl bg-white/10" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-white/5" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="card h-72 p-5" />
        <div className="grid grid-cols-2 gap-3">
          <div className="card h-32" />
          <div className="card h-32" />
          <div className="card h-32" />
          <div className="card h-32" />
        </div>
      </div>
      <div className="card h-40" />
    </div>
  );
}
