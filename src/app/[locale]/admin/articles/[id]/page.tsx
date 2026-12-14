import { notFound } from "next/navigation";
import { isLocale, locales, type Locale } from "@/lib/i18n";
import { db } from "@/lib/db";
import ArticleForm, { type ArticleFormInitial } from "@/components/admin/ArticleForm";

type PageProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

function toLocalInput(date: Date | null) {
  if (!date) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export default async function EditArticlePage({ params, searchParams }: PageProps) {
  const [{ locale: raw, id }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const [article, topics] = await Promise.all([
    db.article.findUnique({
      where: { id },
      include: {
        translations: true,
        tags: { include: { tag: true } },
      },
    }),
    db.topic.findMany({
      orderBy: [{ order: "asc" }, { nameEn: "asc" }],
      select: { id: true, nameEn: true, nameNe: true, nameDe: true },
    }),
  ]);

  if (!article) notFound();

  const translations = Object.fromEntries(
    locales.map((edition: Locale) => {
      const found = article.translations.find((translation) => translation.locale === edition);
      return [
        edition,
        found
          ? {
              title: found.title,
              summary: found.summary,
              body: found.body,
              seoTitle: found.seoTitle ?? "",
              seoDescription: found.seoDescription ?? "",
            }
          : null,
      ];
    }),
  ) as ArticleFormInitial["translations"];

  const initial: ArticleFormInitial = {
    id: article.id,
    slug: article.slug,
    topicId: article.topicId ?? "",
    status: article.status,
    featured: article.featured,
    coverImage: article.coverImage ?? "",
    coverCredit: article.coverCredit ?? "",
    publishedAt: toLocalInput(article.publishedAt),
    tags: article.tags.map(({ tag }) => tag.name),
    translations,
  };

  return (
    <ArticleForm
      locale={locale}
      topics={topics.map((topic) => ({
        id: topic.id,
        name: locale === "ne" ? topic.nameNe : locale === "de" ? topic.nameDe : topic.nameEn,
      }))}
      initial={initial}
      saved={query.saved === "1"}
    />
  );
}
