export function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground mt-2 text-sm">Coming soon.</p>
      </div>
    </div>
  );
}
