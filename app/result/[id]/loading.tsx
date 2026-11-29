export default function Loading() {
  return (
    <main className="page space-y-3" aria-busy="true" aria-label="결과를 불러오는 중">
      <div className="h-4 w-2/3 animate-pulse rounded bg-surface-2 mx-auto" />
      <div className="h-44 animate-pulse rounded-card bg-surface-2" />
      <div className="h-72 animate-pulse rounded-card bg-surface-2" />
      <div className="h-24 animate-pulse rounded-card bg-surface-2" />
    </main>
  );
}
