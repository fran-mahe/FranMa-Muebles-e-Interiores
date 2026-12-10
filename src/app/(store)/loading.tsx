export default function Loading() {
  return (
    <div className="container-page py-10" aria-busy="true">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-cream" />
      <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[4/3] animate-pulse rounded-2xl bg-cream" />
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-cream" />
            <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-cream" />
          </div>
        ))}
      </div>
    </div>
  );
}
