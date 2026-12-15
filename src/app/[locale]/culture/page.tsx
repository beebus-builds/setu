import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { htmlLang, isLocale, locales } from "@/lib/i18n";
import { getTopicArticlesWithTags } from "@/lib/articles";
import { cultureThemes, getSection, sectionBlurb, sectionName } from "@/lib/sections";
import ArticleCard from "@/components/ArticleCard";
import SectionHeading from "@/components/SectionHeading";
import { absoluteUrl } from "@/lib/format";
import { breadcrumbGraph, jsonLdString, websiteId } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };

export const revalidate = 3600;

function cultureCopy(locale: string) {
  if (locale === "ne") {
    return {
      kicker: "संस्कृति र सम्पदा",
      statement:
        "यो डेस्क नेपाली जीवनका दीर्घकालीन कथाहरूका लागि हो — चाडपर्व, आँगन र मन्दिर, भाषा र बोली, शिल्प, भान्सा, गीत र रंगमञ्च। पर्यटनको विज्ञापन होइन; मानिस, समय र सम्झनाको रिपोर्टिङ।",
      themesLabel: "विषयहरू",
      latestLabel: "संस्कृति डेस्कबाट",
      emptyTheme: "यो विषयमा पहिलो रिपोर्ट तयार हुँदैछ।",
      emptyDesk:
        "संस्कृति डेस्कका पहिला रिपोर्ट सम्पादनमा छन्। तलका विषयहरूबाट डेस्क कसरी पढिन्छ, हेर्न सक्नुहुन्छ।",
      readDesk: "सबै संस्कृति रिपोर्ट",
      note: "तस्बिरहरू सम्पादकीय प्रयोगका लागि मात्र; कुनै पनि तस्बिर कृत्रिम रूपमा बनाइएको छैन।",
    };
  }
  if (locale === "de") {
    return {
      kicker: "Kultur & Erbe",
      statement:
        "Dieses Ressort ist für die langen Geschichten des nepalesischen Lebens da — Feste, Höfe und Tempel, Sprachen und Dialekte, Handwerk, Küchen, Lieder und Bühnen. Keine Tourismuswerbung, sondern Reportagen über Menschen, Zeit und Erinnerung.",
      themesLabel: "Themen",
      latestLabel: "Aus dem Kultur-Ressort",
      emptyTheme: "Der erste Bericht zu diesem Thema ist in Arbeit.",
      emptyDesk:
        "Die ersten Berichte des Kultur-Ressorts sind in der Redaktion. Die Themen unten zeigen, wie das Ressort gelesen wird.",
      readDesk: "Alle Kulturbeiträge",
      note: "Bilder nur für die redaktionelle Verwendung; kein Bild ist künstlich erzeugt.",
    };
  }
  return {
    kicker: "Culture & Heritage",
    statement:
      "This desk is for the long stories of Nepali life — festivals, courtyards and temples, languages and dialects, craft, kitchens, songs and stages. Not tourism copy: reporting on people, time and memory.",
    themesLabel: "Themes",
    latestLabel: "From the Culture desk",
    emptyTheme: "The first report on this theme is being prepared.",
    emptyDesk:
      "The Culture desk's first reports are in editing. The themes below show how the desk is read.",
    readDesk: "All culture reports",
    note: "Photographs are used editorially; no image on this page is artificially generated.",
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const section = getSection("culture")!;
  return {
    title: sectionName(section, raw),
    description: sectionBlurb(section, raw),
    alternates: {
      canonical: `/${raw}/culture`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/culture`])),
    },
  };
}

export default async function CulturePage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);
  const copy = cultureCopy(locale);
  const section = getSection("culture")!;

  const filed = await getTopicArticlesWithTags("culture", locale, 40);
  const latest = filed.slice(0, 6);

  const graph = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: sectionName(section, locale),
    description: sectionBlurb(section, locale),
    url: absoluteUrl(`/${locale}/culture`),
    inLanguage: htmlLang[locale],
    isPartOf: { "@id": websiteId },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: filed.length,
      itemListElement: filed.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/${locale}/news/${entry.card.slug}`),
        name: entry.card.title,
      })),
    },
  };

  const breadcrumbs = breadcrumbGraph([
    { name: dict.brand, path: `/${locale}` },
    { name: sectionName(section, locale), path: `/${locale}/culture` },
  ]);

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(graph) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }} />

      {/* The desk's own masthead, set in heritage colours. */}
      <header className="border-b border-line">
        <div className="wrap pt-8 pb-8 lg:pt-10">
          <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-heritage-madder">
            {copy.kicker}
          </p>
          <h1 className="mt-2 max-w-[20ch] font-serif text-[2.7rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink sm:text-[3.6rem]">
            {sectionName(section, locale)}
          </h1>
          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,58ch)_minmax(0,1fr)] lg:items-start">
            <p className="font-serif text-[1.12rem] leading-[1.55] text-ink-soft">{copy.statement}</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-0 lg:justify-self-end lg:text-right">
              {cultureThemes.map((theme) => (
                <li key={theme.slug} className="border-b border-line py-1.5">
                  <a
                    href={`#${theme.slug}`}
                    className="font-sans text-[11px] uppercase tracking-[0.1em] text-muted transition hover:text-heritage-madder"
                  >
                    {theme.name[locale]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      {/* Latest culture reporting, when there is any. */}
      {latest.length > 0 && (
        <section className="wrap pt-8" aria-label={copy.latestLabel}>
          <SectionHeading label={copy.latestLabel} href={`/${locale}/news?topic=culture`} linkLabel={copy.readDesk} />
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {latest.slice(0, 3).map((entry) => (
              <ArticleCard key={entry.card.id} article={entry.card} locale={locale} dict={dict} />
            ))}
          </div>
        </section>
      )}

      {/* The desk, read theme by theme. */}
      <section className="wrap py-10" aria-label={copy.themesLabel}>
        <SectionHeading label={copy.themesLabel} />
        {filed.length === 0 && (
          <p className="mb-6 max-w-[62ch] text-[13.5px] leading-relaxed text-muted">{copy.emptyDesk}</p>
        )}
        <div>
          {cultureThemes.map((theme) => {
            const stories = filed.filter((entry) => entry.tags.includes(theme.tag)).slice(0, 3);
            return (
              <section
                key={theme.slug}
                id={theme.slug}
                className="grid scroll-mt-24 gap-4 border-b border-line py-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10"
              >
                <div>
                  <h2 className="font-serif text-[1.35rem] leading-tight text-ink">{theme.name[locale]}</h2>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{theme.blurb[locale]}</p>
                </div>
                {stories.length > 0 ? (
                  <ul className="grid gap-x-8 gap-y-0 sm:grid-cols-2 lg:grid-cols-3">
                    {stories.map((entry) => (
                      <li key={entry.card.id} className="border-t border-ink/70 pt-2">
                        <Link
                          href={`/${locale}/news/${entry.card.slug}`}
                          className="font-serif text-[1.02rem] leading-[1.3] text-ink transition hover:text-heritage-madder"
                        >
                          {entry.card.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="border-t border-line pt-2 text-[12.5px] leading-relaxed text-muted">
                    {copy.emptyTheme}
                  </p>
                )}
              </section>
            );
          })}
        </div>
        <p className="mt-6 max-w-[70ch] font-sans text-[11px] leading-relaxed text-muted">{copy.note}</p>
      </section>
    </div>
  );
}
