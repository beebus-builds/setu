import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";

type PageProps = { params: Promise<{ locale: string }> };

export default async function AdminWirePage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-ink">Wire engine retired</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
          Setu no longer drafts news automatically. Stories are written and published manually in
          the newsroom, in English, Nepali and German. The old feed sources are dormant, queued wire
          drafts have been cleared, and the scheduled engine endpoint now returns 410 Gone.
        </p>
      </div>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          What stays live
        </h3>
        <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-muted">
          <li>Calendar: German holidays, Nepal fixed days and international observances are generated for any year.</li>
          <li>Weather: Kathmandu and Berlin forecasts refresh from Open-Meteo.</li>
          <li>Prices: ECB/Frankfurter and Yahoo Finance readings sync on the public page and by daily cron.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/${locale}/admin/articles/new`}
            className="rounded-full bg-accent px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-accent-dark"
          >
            + Write manually
          </Link>
          <Link
            href={`/${locale}/admin`}
            className="rounded-full border border-line px-4 py-2 text-[12px] font-semibold text-ink-soft transition hover:border-accent hover:text-accent"
          >
            Newsroom overview
          </Link>
        </div>
      </section>
    </div>
  );
}
