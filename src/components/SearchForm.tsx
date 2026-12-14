import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "@/i18n/dictionaries";
import { SearchIcon } from "@/components/icons";

export default function SearchForm({
  locale,
  dict,
  defaultValue = "",
  compact = false,
}: {
  locale: Locale;
  dict: Dictionary;
  defaultValue?: string;
  compact?: boolean;
}) {
  return (
    <form
      action={`/${locale}/search`}
      method="get"
      role="search"
      className={`flex items-center gap-2 rounded-full border border-line bg-surface ${
        compact ? "px-3 py-1.5" : "px-4 py-2"
      }`}
    >
      <SearchIcon className={compact ? "h-4 w-4 text-muted" : "h-5 w-5 text-muted"} />
      <input
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={dict.ui.searchPlaceholder}
        aria-label={dict.ui.searchPlaceholder}
        maxLength={100}
        className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/80"
      />
      {defaultValue && (
        <Link
          href={`/${locale}/search`}
          aria-label={
            locale === "ne" ? "खोज खाली गर्नुहोस्" : locale === "de" ? "Suche löschen" : "Clear search"
          }
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-paper-deep hover:text-accent active:scale-95"
        >
          <span aria-hidden="true" className="text-base leading-none">
            ×
          </span>
        </Link>
      )}
      <button
        type="submit"
        className={`inline-flex shrink-0 items-center rounded-full bg-ink font-semibold text-paper transition hover:bg-accent active:scale-[.98] ${
          compact ? "min-h-9 px-3.5 text-[11.5px]" : "min-h-10 px-4 text-xs"
        }`}
      >
        {dict.ui.searchButton}
      </button>
    </form>
  );
}
