import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import { deleteTopicAction } from "@/actions/topics";
import TopicForm from "@/components/admin/TopicForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

type PageProps = { params: Promise<{ locale: string }> };

export default async function AdminTopicsPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const topics = await db.topic.findMany({
    orderBy: [{ order: "asc" }, { nameEn: "asc" }],
    include: { _count: { select: { articles: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-ink">Topics</h2>
        <p className="mt-0.5 text-[12px] text-muted">
          The sections shown in the navigation, on the homepage and in the footer.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          {topics.map((topic) => (
            <div key={topic.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">
                    {topic.nameEn}
                    <span className="ml-2 text-[11px] font-normal text-muted" lang="ne">
                      {topic.nameNe}
                    </span>
                    <span className="ml-2 text-[11px] font-normal text-muted" lang="de">
                      {topic.nameDe}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    /{topic.slug} · {topic._count.articles} articles
                  </p>
                </div>
                <form action={deleteTopicAction}>
                  <input type="hidden" name="id" value={topic.id} />
                  <ConfirmSubmitButton
                    message={`Delete topic “${topic.nameEn}”? Articles will keep running without a topic.`}
                    className="rounded-full p-1.5 text-muted transition hover:bg-accent/10 hover:text-accent"
                  />
                </form>
              </div>

              <details className="mt-2">
                <summary className="cursor-pointer text-[11.5px] font-medium text-accent">
                  Edit
                </summary>
                <div className="mt-3 border-t border-line pt-3">
                  <TopicForm
                    topic={{
                      id: topic.id,
                      slug: topic.slug,
                      nameEn: topic.nameEn,
                      nameNe: topic.nameNe,
                      nameDe: topic.nameDe,
                      blurbEn: topic.blurbEn ?? "",
                      blurbNe: topic.blurbNe ?? "",
                      blurbDe: topic.blurbDe ?? "",
                    }}
                  />
                </div>
              </details>
            </div>
          ))}
          {topics.length === 0 && (
            <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-xs text-muted">
              No topics yet.
            </p>
          )}
        </div>

        <aside className="h-fit rounded-xl border border-line bg-surface p-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
            Add a topic
          </h3>
          <div className="mt-3">
            <TopicForm />
          </div>
        </aside>
      </div>

      <p className="text-[11px] text-muted">Locale: {locale}</p>
    </div>
  );
}
