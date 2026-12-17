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
    (candidate) => candidate === 1 || candidate === totalPages || Math.abs(candidate - page) <= 1,
  );

  return (
    <nav
      className="mt-10 flex items-center justify-center gap-4 border-t border-line pt-3 font-sans text-[11px] uppercase tracking-[0.1em]"
      aria-label="Pagination"
    >
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          className="inline-flex h-7 min-w-7 items-center justify-center border border-transparent text-ink-soft transition hover:border-line-strong hover:text-accent active:scale-90"
        >
          ←
        </Link>
      ) : (
        <span className="text-muted/40">←</span>
      )}

      {pages.map((candidate, index) => {
        const previous = pages[index - 1];
        const gap = previous && candidate - previous > 1;
        return (
          <span key={candidate} className="flex items-center gap-4">
            {gap && <span className="text-muted">…</span>}
            {candidate === page ? (
              <span
                aria-current="page"
                className="inline-flex h-7 min-w-7 items-center justify-center border border-accent font-semibold text-accent"
              >
                {candidate}
              </span>
            ) : (
              <Link
                href={href(candidate)}
                className="inline-flex h-7 min-w-7 items-center justify-center border border-transparent text-ink-soft transition hover:border-line-strong hover:text-accent active:scale-90"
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
          className="inline-flex h-7 min-w-7 items-center justify-center border border-transparent text-ink-soft transition hover:border-line-strong hover:text-accent active:scale-90"
        >
          →
        </Link>
      ) : (
        <span className="text-muted/40">→</span>
      )}
    </nav>
  );
}
