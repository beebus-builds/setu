import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getCalendarAdminData } from "@/lib/calendar";
import {
  deleteCalendarEventAction,
  reviewCalendarEventAction,
} from "@/actions/calendar";
import { isRegion, regionLabel } from "@/lib/holidays";
import CalendarEventForm from "@/components/admin/CalendarEventForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

type PageProps = { params: Promise<{ locale: string }> };

function shortDate(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

export default async function AdminCalendarPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const { pending, managed } = await getCalendarAdminData();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-ink">Calendar dates</h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Approve community submissions and add festivals, holidays or newsroom dates.
        </p>
      </div>

      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Community submissions · {pending.length}
        </h3>
        <div className="mt-3 space-y-2">
          {pending.map((event) => (
            <div
              key={event.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4"
            >
              <div>
                <p className="text-[13px] font-semibold text-ink">{event.titleEn}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {shortDate(event.date)} ·{" "}
                  {isRegion(event.region) ? regionLabel.en[event.region] : event.region} ·{" "}
                  {event.kind}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  From {event.createdBy?.name ?? "a reader"} ({event.createdBy?.email ?? "—"})
                </p>
                {event.noteEn && (
                  <p className="mt-1 text-[11px] text-ink-soft">{event.noteEn}</p>
                )}
              </div>
              <div className="flex gap-2">
                <form action={reviewCalendarEventAction}>
                  <input type="hidden" name="id" value={event.id} />
                  <input type="hidden" name="status" value="APPROVED" />
                  <button
                    type="submit"
                    className="rounded-full bg-jade px-3 py-1.5 text-[11px] font-semibold text-white transition hover:opacity-90"
                  >
                    Approve
                  </button>
                </form>
                <form action={reviewCalendarEventAction}>
                  <input type="hidden" name="id" value={event.id} />
                  <input type="hidden" name="status" value="REJECTED" />
                  <button
                    type="submit"
                    className="rounded-full border border-line px-3 py-1.5 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent"
                  >
                    Reject
                  </button>
                </form>
              </div>
            </div>
          ))}
          {pending.length === 0 && (
            <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-xs text-muted">
              No submissions waiting.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Add a date
        </h3>
        <p className="mt-1 text-[11px] text-muted">
          Desk-created dates appear immediately. Keep lunar dates aligned with the Panchang.
        </p>
        <div className="mt-4">
          <CalendarEventForm />
        </div>
      </section>

      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Managed dates · latest {managed.length}
        </h3>
        <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-[12px]">
            <thead className="border-b border-line text-[10px] uppercase tracking-[0.1em] text-muted">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2">Region</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {managed.map((event) => (
                <tr key={event.id}>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums text-muted">
                    {shortDate(event.date)}
                  </td>
                  <td className="px-3 py-2 text-ink">{event.titleEn}</td>
                  <td className="px-3 py-2 text-muted">{event.region}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        event.status === "APPROVED"
                          ? "bg-jade/10 text-jade"
                          : "bg-paper-deep text-muted"
                      }`}
                    >
                      {event.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <form action={deleteCalendarEventAction} className="inline">
                      <input type="hidden" name="id" value={event.id} />
                      <ConfirmSubmitButton
                        message={`Delete “${event.titleEn}”?`}
                        className="rounded-full p-1.5 text-muted transition hover:bg-accent/10 hover:text-accent"
                      />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {managed.length === 0 && (
            <p className="px-4 py-8 text-center text-xs text-muted">
              No desk-managed dates yet — the built-in holiday list still shows.
            </p>
          )}
        </div>
      </section>

      <p className="text-[11px] text-muted">Locale {locale}</p>
    </div>
  );
}
