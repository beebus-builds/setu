import type { Locale } from "@/lib/i18n";

export default function EmptyState({
  title,
  hint,
  locale,
  action,
}: {
  title: string;
  hint?: string;
  locale: Locale;
  action?: { href: string; label: string };
}) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface/60 px-6 py-14 text-center">
      <p className="font-serif text-2xl text-ink" lang="ne">
        सेतु
      </p>
      <p className="mt-3 text-sm font-medium text-ink-soft">{title}</p>
      {hint && <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted">{hint}</p>}
      {action && (
        <a
          href={action.href}
          className="mt-5 inline-block rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-dark"
        >
          {action.label}
        </a>
      )}
      <span className="sr-only">{locale}</span>
    </div>
  );
}
