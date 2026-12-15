import type { Locale } from "@/lib/i18n";

/**
 * An honest empty state: a rule, a line in the paper's own voice, and the way
 * onwards. Deliberately not a dashed placeholder box.
 */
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
    <div className="py-8">
      <p className="font-serif text-[1.6rem] leading-tight text-ink" lang="ne">
        {locale === "ne" ? "अझै केही छैन" : locale === "de" ? "Noch nichts hier" : "Nothing filed yet"}
      </p>
      <p className="mt-2 max-w-[52ch] text-[13.5px] leading-relaxed text-ink-soft">{title}</p>
      {hint && <p className="mt-1 max-w-[52ch] text-[12.5px] leading-relaxed text-muted">{hint}</p>}
      {action && (
        <a
          href={action.href}
          className="mt-4 inline-block border-b border-accent pb-0.5 font-sans text-[11.5px] uppercase tracking-[0.1em] text-accent transition hover:text-accent-dark"
        >
          {action.label} →
        </a>
      )}
    </div>
  );
}
