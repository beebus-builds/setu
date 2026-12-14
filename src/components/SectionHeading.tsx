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
    <div className={`mb-6 flex items-end justify-between gap-4 border-b-2 border-ink/85 pb-2.5 ${className}`}>
      <h2 className="flex items-center gap-2.5 font-sans text-[12px] font-extrabold uppercase tracking-[0.24em] text-ink">
        <span className="inline-block h-3.5 w-1.5 bg-accent" aria-hidden="true" />
        {label}
      </h2>
      {href && (
        <Link
          href={href}
          className="group shrink-0 font-sans text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent transition hover:text-accent-dark"
        >
          {linkLabel} <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      )}
    </div>
  );
}
