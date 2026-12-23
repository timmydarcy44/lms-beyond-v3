export default function EntrepriseLoading() {
  return (
    <div className="min-h-screen animate-pulse bg-transparent px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto h-4 w-32 rounded bg-white/10" />
        <div className="mx-auto mt-4 h-10 w-72 rounded bg-white/10" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/10" />
          ))}
        </div>
        <div className="mt-10 h-64 rounded-2xl bg-white/10" />
      </div>
    </div>
  );
}
