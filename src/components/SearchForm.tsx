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
      className="flex items-end gap-2 border-b border-line-strong pb-1.5 transition focus-within:border-accent"
    >
      <SearchIcon className={compact ? "mb-0.5 h-4 w-4 text-muted" : "mb-0.5 h-5 w-5 text-muted"} />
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
            locale === "ne" ? "खोज हटाउनुहोस्" : locale === "de" ? "Suche löschen" : "Clear search"
          }
          className="mb-0.5 text-[11px] uppercase tracking-[0.1em] text-muted transition hover:text-accent"
        >
          {locale === "ne" ? "हटाउनु" : locale === "de" ? "Löschen" : "Clear"}
        </Link>
      )}
      <button
        type="submit"
        className={`shrink-0 bg-ink font-semibold text-paper transition hover:bg-accent active:scale-[.97] ${
          compact ? "min-h-8 px-3 text-[11px]" : "min-h-9 px-4 text-[11.5px]"
        }`}
      >
        {dict.ui.searchButton}
      </button>
    </form>
  );
}
