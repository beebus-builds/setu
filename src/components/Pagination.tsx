import Link from "next/link";

export default function Pagination({
  page,
  totalPages,
  basePath,
  searchParams = {},
}: {
  page: number;
  totalPages: number;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value) params.set(key, value);
    }
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (candidate) =>
      candidate === 1 ||
      candidate === totalPages ||
      Math.abs(candidate - page) <= 1,
  );

  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft transition hover:border-accent hover:text-accent"
        >
          ←
        </Link>
      ) : (
        <span className="rounded-full border border-line/50 px-3 py-1.5 text-xs text-muted/40">←</span>
      )}

      {pages.map((candidate, index) => {
        const previous = pages[index - 1];
        const gap = previous && candidate - previous > 1;
        return (
          <span key={candidate} className="flex items-center gap-1.5">
            {gap && <span className="px-1 text-xs text-muted">…</span>}
            {candidate === page ? (
              <span className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-paper">
                {candidate}
              </span>
            ) : (
              <Link
                href={href(candidate)}
                className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft transition hover:border-accent hover:text-accent"
              >
                {candidate}
              </Link>
            )}
          </span>
        );
      })}

      {page < totalPages ? (
        <Link
          href={href(page + 1)}
          className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft transition hover:border-accent hover:text-accent"
        >
          →
        </Link>
      ) : (
        <span className="rounded-full border border-line/50 px-3 py-1.5 text-xs text-muted/40">→</span>
      )}
    </nav>
  );
}
