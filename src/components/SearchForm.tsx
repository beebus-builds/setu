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
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={dict.ui.searchPlaceholder}
        aria-label={dict.ui.searchPlaceholder}
        maxLength={100}
        className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/80"
      />
      <button
        type="submit"
        className={`shrink-0 rounded-full bg-ink font-semibold text-paper transition hover:bg-accent ${
          compact ? "px-3 py-1 text-[11.5px]" : "px-4 py-1.5 text-xs"
        }`}
      >
        {dict.ui.searchButton}
      </button>
    </form>
  );
}
