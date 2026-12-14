import type { ArticleCardData } from "@/lib/articles";
import type { Locale } from "@/lib/i18n";

const palettes = [
  "from-[#1e3a34] via-[#2d554a] to-[#7a9b8a]",
  "from-[#4a1d20] via-[#8b3037] to-[#d7a08a]",
  "from-[#2b2f4a] via-[#4a527a] to-[#a9b2cc]",
  "from-[#4a3418] via-[#8a6a35] to-[#e0c99a]",
  "from-[#23303d] via-[#3d5566] to-[#93a9b5]",
];

function paletteFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  return palettes[hash % palettes.length];
}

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
    <figure className={`relative overflow-hidden rounded-xl ring-1 ring-ink/10 ${ratio} ${className}`}>
      {article.coverImage ? (
        <img
          src={article.coverImage}
          alt={article.title}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      ) : (
        <div
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${paletteFor(
            article.slug,
          )}`}
          aria-hidden="true"
        >
          <span className="font-serif text-6xl text-white/25" lang="ne">
            सेतु
          </span>
        </div>
      )}
      {article.coverCredit && (
        <figcaption className="absolute bottom-0 right-0 bg-black/55 px-2 py-0.5 text-[9px] uppercase tracking-wider text-white/80">
          {article.coverCredit}
        </figcaption>
      )}
      {!article.coverImage && (
        <span className="sr-only">{locale === "ne" ? "तस्बिर उपलब्ध छैन" : "Illustration"}</span>
      )}
    </figure>
  );
}
