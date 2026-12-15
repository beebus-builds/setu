import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[60vh] max-w-xl flex-col justify-center py-20">
      <p className="font-serif text-5xl leading-none text-accent/50" lang="ne">
        सेतु
      </p>
      <h1 className="mt-4 border-b border-ink pb-2 font-serif text-[2.2rem] font-medium leading-none tracking-[-0.02em] text-ink">
        404
      </h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
        This page could not be found. · यो पृष्ठ भेटिएन। · Diese Seite wurde nicht gefunden.
      </p>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2 font-sans text-[11px] uppercase tracking-[0.1em]">
        <Link href="/en" className="text-accent transition hover:text-accent-dark">
          English →
        </Link>
        <Link href="/ne" className="text-ink-soft transition hover:text-accent">
          नेपाली
        </Link>
        <Link href="/de" className="text-ink-soft transition hover:text-accent">
          Deutsch
        </Link>
      </div>
    </div>
  );
}
