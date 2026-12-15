import Link from "next/link";

/**
 * A section head: the desk name in small caps, a hairline across the column,
 * and the way to the full desk on the right. Deliberately plain — the
 * headline underneath is the loud thing on the page.
 */
export default function SectionHeading({
  label,
  href,
  linkLabel,
  className = "",
}: {
  label: string;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={`mb-5 flex items-baseline justify-between gap-4 border-b border-ink pb-1.5 ${className}`}
    >
      <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
        {label}
      </h2>
      {href && linkLabel && (
        <Link
          href={href}
          className="shrink-0 font-sans text-[11px] uppercase tracking-[0.1em] text-accent transition hover:text-accent-dark"
        >
          {linkLabel} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}
