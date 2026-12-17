import type { ArticleCardData } from "@/lib/articles";
import type { Locale } from "@/lib/i18n";

/**
 * Story art. When a story has a photograph we show it plainly — no rounded
 * frame; the only motion is a slow, slight zoom when a reader hovers the card
 * (still under reduced motion), and the credit line stays put where the
 * picture ends. When it does not, we do not invent one: the space carries the
 * desk's name in the paper's own type, set on a warm ground, so a text-only
 * story still reads as part of the page rather than a broken image.
 */
export default function CoverImage({
  article,
  locale,
  className = "",
  sizes,
  priority = false,
  ratio = "aspect-[16/10]",
}: {
  article: Pick<ArticleCardData, "slug" | "title" | "coverImage" | "coverCredit" | "topic">;
  locale: Locale;
  className?: string;
  sizes?: string;
  priority?: boolean;
  ratio?: string;
}) {
  return (
    <figure className={`relative overflow-hidden bg-paper-deep ${ratio} ${className}`}>
      {article.coverImage ? (
        <img
          src={article.coverImage}
          alt={article.title}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-out motion-reduce:transform-none motion-reduce:transition-none group-hover:scale-[1.035]"
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-2 border border-line px-4 text-center"
          aria-hidden="true"
        >
          <span className="h-px w-8 bg-line-strong" />
          <span className="font-serif text-[15px] italic leading-tight text-muted">
            {article.topic?.name ?? "Setu"}
          </span>
          <span className="h-px w-8 bg-line-strong" />
        </div>
      )}
      {article.coverCredit && (
        <figcaption className="absolute bottom-0 left-0 max-w-full bg-ink/70 px-2 py-0.5 text-[9px] uppercase tracking-[0.1em] text-paper/85">
          {article.coverCredit}
        </figcaption>
      )}
      {!article.coverImage && (
        <span className="sr-only">
          {locale === "ne" ? "चित्र उपलब्ध छैन" : locale === "de" ? "Kein Bild verfügbar" : "No photograph available"}
        </span>
      )}
    </figure>
  );
}
