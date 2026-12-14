import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import ArticleForm, { type ArticleFormInitial } from "@/components/admin/ArticleForm";

type PageProps = { params: Promise<{ locale: string }> };

export default async function NewArticlePage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const topics = await db.topic.findMany({
    orderBy: [{ order: "asc" }, { nameEn: "asc" }],
    select: { id: true, nameEn: true, nameNe: true, nameDe: true },
  });

  const initial: ArticleFormInitial = {
    slug: "",
    topicId: "",
    status: "DRAFT",
    featured: false,
    coverImage: "",
    coverCredit: "",
    publishedAt: "",
    tags: [],
    translations: { en: null, ne: null, de: null },
  };

  return (
    <ArticleForm
      locale={locale}
      topics={topics.map((topic) => ({
        id: topic.id,
        name: locale === "ne" ? topic.nameNe : locale === "de" ? topic.nameDe : topic.nameEn,
      }))}
      initial={initial}
    />
  );
}
