import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[60vh] max-w-xl flex-col items-center justify-center py-20 text-center">
      <p className="font-serif text-5xl text-accent/40" lang="ne">
        सेतु
      </p>
      <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">404</h1>
      <p className="mt-2 text-sm text-muted">
        This page could not be found. · यो पृष्ठ भेटिएन। · Diese Seite wurde nicht gefunden.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/en" className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-paper">
          English
        </Link>
        <Link href="/ne" className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink-soft">
          नेपाली
        </Link>
        <Link href="/de" className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink-soft">
          Deutsch
        </Link>
      </div>
    </div>
  );
}
