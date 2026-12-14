import Link from "next/link";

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
    <div className={`mb-5 flex items-end justify-between gap-4 border-b border-ink/15 pb-2 ${className}`}>
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink">{label}</h2>
      {href && (
        <Link
          href={href}
          className="text-[11.5px] font-medium text-accent transition hover:text-accent-dark"
        >
          {linkLabel} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}
