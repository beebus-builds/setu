"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { htmlLang, localeNames, locales, type Locale } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import {
  pickVoice,
  splitSpeechChunks,
  stripMarkdownForSpeech,
  type VoiceLike,
} from "@/lib/speech";

export type ArticleEdition = {
  locale: Locale;
  title: string;
  summary: string;
  /** Markdown source (rendered client-side with the same renderer as the server). */
  body: string;
  human: boolean;
};

type Labels = {
  listen: string;
  stop: string;
  pause: string;
  resume: string;
  speed: string;
  slow: string;
  natural: string;
  normal: string;
  voiceUnavailable: string;
  autoTranslate: string;
  translating: string;
  machineTranslation: string;
  translationFailed: string;
  viewIn: string;
  bilingual: string;
  bilingualHint: string;
};

const SPEEDS = [
  { rate: 0.78, labelKey: "slow" },
  { rate: 0.88, labelKey: "natural" },
  { rate: 1, labelKey: "normal" },
] as const;

/**
 * Article header + reader tools.
 *
 * - Language toggle (EN / नेपाली / Deutsch): human editions switch instantly;
 *   a missing edition is machine-translated on demand via /api/translate and
 *   cached in localStorage, so flipping back and forth is free afterwards.
 * - Read-aloud: speaks the edition currently on screen (any of the three
 *   languages), sentence-chunked at a calm default pace (0.88x) with the
 *   most natural installed voice for that language.
 */
export default function ArticleTools({
  editions,
  sourceLocale,
  uiLocale,
  slug,
  sourceUpdatedAt,
  badges,
  byline,
  shareRow,
  cover,
  fallbackNotice,
  labels,
}: {
  /** Human-translated editions that exist for this story (always includes the source). */
  editions: ArticleEdition[];
  /** Locale of the master edition the page was rendered with. */
  sourceLocale: Locale;
  /** URL locale — the language of the surrounding UI labels. */
  uiLocale: Locale;
  slug: string;
  sourceUpdatedAt: string;
  badges: ReactNode;
  byline: ReactNode;
  shareRow: ReactNode;
  cover: ReactNode;
  fallbackNotice: ReactNode;
  labels: Labels;
}) {
  const [selected, setSelected] = useState<Locale>(sourceLocale);
  const [machineEditions, setMachineEditions] = useState<Partial<Record<Locale, ArticleEdition>>>({});
  const [loadingLocale, setLoadingLocale] = useState<Locale | null>(null);
  const [translationFailed, setTranslationFailed] = useState(false);
  const [bilingual, setBilingual] = useState(false);

  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [supported, setSupported] = useState(false);
  const [voices, setVoices] = useState<VoiceLike[]>([]);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [rate, setRate] = useState(0.88);
  const fontSizes = ["1rem", "1.0625rem", "1.25rem"] as const;
  const [fontStep, setFontStep] = useState(1);
  const resumeTimer = useRef<number | undefined>(undefined);

  const humanByLocale = useMemo(() => {
    const map = new Map<Locale, ArticleEdition>();
    for (const edition of editions) map.set(edition.locale, edition);
    return map;
  }, [editions]);

  const editionFor = useCallback(
    (locale: Locale): ArticleEdition | undefined =>
      humanByLocale.get(locale) ?? machineEditions[locale],
    [humanByLocale, machineEditions],
  );

  const selectedEdition = editionFor(selected) ?? editions[0];
  const compareLocale: Locale | null =
    selected === "en"
      ? (humanByLocale.has(sourceLocale) && sourceLocale !== "en" ? sourceLocale : null) ??
        (locales.find((loc) => loc !== "en" && humanByLocale.has(loc)) ?? null)
      : humanByLocale.has("en")
        ? "en"
        : sourceLocale !== selected
          ? sourceLocale
          : null;
  const compareEdition = compareLocale ? editionFor(compareLocale) : undefined;
  const canBilingual = Boolean(
    compareLocale && compareLocale !== selected && humanByLocale.has(compareLocale),
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (resumeTimer.current !== undefined) {
      window.clearInterval(resumeTimer.current);
      resumeTimer.current = undefined;
    }
    setSpeaking(false);
    setPaused(false);
  }, []);

  useEffect(() => {
    try {
      const savedFont = Number(window.localStorage.getItem("setu-article-font"));
      if (Number.isInteger(savedFont) && savedFont >= 0 && savedFont <= 2) {
        setFontStep(savedFont);
      }
      const savedRate = Number(window.localStorage.getItem("setu-speech-rate"));
      if (SPEEDS.some((s) => s.rate === savedRate)) setRate(savedRate);
    } catch {
      // storage unavailable (private mode) — keep defaults
    }
    const hasSpeech = typeof window !== "undefined" && "speechSynthesis" in window;
    setSupported(hasSpeech);
    if (!hasSpeech) return;

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        setVoices(list);
        setVoicesLoaded(true);
      }
    };
    loadVoices();
    // Chrome populates voices asynchronously via voiceschanged.
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    const fallback = window.setTimeout(loadVoices, 1500);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.clearTimeout(fallback);
      window.speechSynthesis.cancel();
      if (resumeTimer.current !== undefined) window.clearInterval(resumeTimer.current);
    };
  }, []);

  /** Resolve once the browser has published its voice list (or after a wait). */
  const ensureVoices = useCallback(async (): Promise<VoiceLike[]> => {
    const synth = window.speechSynthesis;
    const current = synth.getVoices();
    if (current.length > 0) {
      setVoices(current);
      setVoicesLoaded(true);
      return current;
    }
    return new Promise((resolve) => {
      const timer = window.setTimeout(() => {
        synth.removeEventListener("voiceschanged", onChange);
        const list = synth.getVoices();
        setVoices(list);
        setVoicesLoaded(true);
        resolve(list);
      }, 1200);
      const onChange = () => {
        const list = synth.getVoices();
        if (list.length > 0) {
          window.clearTimeout(timer);
          synth.removeEventListener("voiceschanged", onChange);
          setVoices(list);
          setVoicesLoaded(true);
          resolve(list);
        }
      };
      synth.addEventListener("voiceschanged", onChange);
    });
  }, []);

  const speakEdition = useCallback(
    async (edition: ArticleEdition, rateOverride?: number) => {
      if (!supported) return;
      stopSpeech();
      const available = await ensureVoices();
      const voice = pickVoice(available, htmlLang[edition.locale]);
      const text = [
        edition.title,
        edition.summary,
        stripMarkdownForSpeech(edition.body),
      ]
        .filter(Boolean)
        .join("\n\n");
      const chunks = splitSpeechChunks(text);
      if (chunks.length === 0) return;

      const synth = window.speechSynthesis;
      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = htmlLang[edition.locale];
        if (voice) utterance.voice = voice;
        utterance.rate = rateOverride ?? rate;
        utterance.pitch = 1;
        utterance.volume = 1;
        if (index === chunks.length - 1) {
          utterance.onend = () => stopSpeech();
          utterance.onerror = () => stopSpeech();
        }
        synth.speak(utterance);
      });
      setSpeaking(true);
      setPaused(false);
      // Chrome stalls long read-aloud sessions when the tab is backgrounded;
      // a periodic resume keeps a queued, sentence-chunked reading flowing.
      resumeTimer.current = window.setInterval(() => {
        try {
          if (synth.speaking && !synth.paused) synth.resume();
        } catch {
          // ignore — speech unsupported in this context
        }
      }, 4000);
    },
    [supported, ensureVoices, rate, stopSpeech],
  );

  const toggleSpeech = () => {
    if (speaking) {
      stopSpeech();
      return;
    }
    void speakEdition(selectedEdition);
  };

  const togglePause = () => {
    if (!supported) return;
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const applyRate = (next: number) => {
    setRate(next);
    try {
      window.localStorage.setItem("setu-speech-rate", String(next));
    } catch {
      // ignore unavailable storage
    }
    if (speaking) void speakEdition({ ...selectedEdition }, next);
  };

  const selectLanguage = async (to: Locale) => {
    if (to === selected || loadingLocale) return;
    stopSpeech();
    setTranslationFailed(false);
    if (editionFor(to)) {
      setSelected(to);
      return;
    }

    const cacheKey = `setu-auto:${slug}:${to}:${sourceUpdatedAt}`;
    try {
      const cached = window.localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as ArticleEdition;
        setMachineEditions((prev) => ({ ...prev, [to]: parsed }));
        setSelected(to);
        return;
      }
    } catch {
      // storage unavailable or corrupt — fall through to the network
    }

    setLoadingLocale(to);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, to }),
      });
      if (!res.ok) throw new Error(`translate HTTP ${res.status}`);
      const data = (await res.json()) as {
        machine: boolean;
        locale: Locale;
        title: string;
        summary: string;
        body: string;
      };
      const edition: ArticleEdition = {
        locale: data.locale,
        title: data.title,
        summary: data.summary,
        body: data.body,
        human: !data.machine,
      };
      setMachineEditions((prev) => ({ ...prev, [to]: edition }));
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify(edition));
      } catch {
        // ignore quota/unavailable storage
      }
      setSelected(to);
    } catch {
      setTranslationFailed(true);
    } finally {
      setLoadingLocale(null);
    }
  };

  const applyFontStep = (step: number) => {
    setFontStep(step);
    try {
      window.localStorage.setItem("setu-article-font", String(step));
    } catch {
      // ignore unavailable storage
    }
  };

  const fontLabel =
    uiLocale === "ne" ? "अक्षर आकार" : uiLocale === "de" ? "Schriftgröße" : "Text size";
  const showingMachine = selectedEdition && !selectedEdition.human;
  const hasVoiceForSelected =
    !voicesLoaded || Boolean(pickVoice(voices, htmlLang[selected]));

  const buttonClass =
    "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent disabled:cursor-wait disabled:opacity-60";

  return (
    <div lang={selected}>
      <header>
        <div className="flex flex-wrap items-center gap-2">{badges}</div>
        <h1 className="mt-3 text-balance font-serif text-[2.3rem] font-extrabold leading-[1.05] text-ink sm:text-[3rem]">
          {selectedEdition.title}
        </h1>
        <p className="speakable-summary mt-4 font-serif text-[1.22rem] italic leading-relaxed text-ink-soft">
          {selectedEdition.summary}
        </p>
        {byline}
      </header>

      {shareRow}

      {selected === sourceLocale && sourceLocale !== uiLocale && fallbackNotice}

      {showingMachine && (
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-jade/40 bg-jade/10 px-3 py-1.5 text-[11px] font-medium text-jade">
          <span aria-hidden="true">✦</span>
          {labels.machineTranslation.replace(
            "{source}",
            localeNames[sourceLocale],
          )}
        </p>
      )}

      {cover}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={labels.viewIn}
        >
          {locales.map((option) => {
            const isHuman = humanByLocale.has(option);
            const isMachine = !isHuman && option !== sourceLocale;
            const active = option === selected;
            const loading = loadingLocale === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => void selectLanguage(option)}
                disabled={loadingLocale !== null}
                aria-pressed={active}
                title={
                  isMachine
                    ? `${labels.autoTranslate}: ${localeNames[option]}`
                    : localeNames[option]
                }
                className={`${buttonClass} ${active ? "border-accent bg-accent/10 text-accent" : ""}`}
              >
                {loading ? (
                  <span aria-hidden="true">…</span>
                ) : option === "ne" ? (
                  "नेपाली"
                ) : (
                  localeNames[option]
                )}
                {isMachine && !loading && (
                  <span aria-hidden="true" className="text-jade">
                    ✦
                  </span>
                )}
                {isMachine && <span className="sr-only">({labels.autoTranslate})</span>}
              </button>
            );
          })}
        </div>

        {canBilingual && (
          <button
            type="button"
            onClick={() => setBilingual((value) => !value)}
            className={`${buttonClass} ${bilingual ? "border-accent text-accent" : ""}`}
            aria-pressed={bilingual}
          >
            <span aria-hidden="true">⇄</span>
            {labels.bilingual}
          </button>
        )}

        <div className="ml-auto flex items-center gap-1" role="group" aria-label={fontLabel}>
          <span className="sr-only">{fontLabel}</span>
          {(["A−", "A", "A+"] as const).map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => applyFontStep(index)}
              aria-pressed={fontStep === index}
              title={fontLabel}
              className={`${buttonClass} px-2.5 ${fontStep === index ? "border-accent text-accent" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {supported && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSpeech}
            className={`${buttonClass} ${speaking ? "border-accent text-accent" : ""}`}
            aria-pressed={speaking}
          >
            <span aria-hidden="true">{speaking ? "■" : "▶"}</span>
            {speaking ? labels.stop : labels.listen}
          </button>

          {speaking && (
            <button
              type="button"
              onClick={togglePause}
              className={buttonClass}
              aria-pressed={paused}
            >
              <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
              {paused ? labels.resume : labels.pause}
            </button>
          )}

          <div
            className="flex items-center gap-1"
            role="group"
            aria-label={labels.speed}
          >
            <span className="sr-only">{labels.speed}</span>
            {SPEEDS.map((speed) => (
              <button
                key={speed.rate}
                type="button"
                onClick={() => applyRate(speed.rate)}
                aria-pressed={rate === speed.rate}
                title={`${labels.speed}: ${labels[speed.labelKey]}`}
                className={`${buttonClass} px-2.5 ${rate === speed.rate ? "border-accent text-accent" : ""}`}
              >
                {labels[speed.labelKey]}
              </button>
            ))}
          </div>

          <span className="text-[11px] text-muted">
            {localeNames[selected]}
          </span>
        </div>
      )}

      {supported && !hasVoiceForSelected && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted" role="note">
          {labels.voiceUnavailable.replace("{language}", localeNames[selected])}
        </p>
      )}

      {loadingLocale && (
        <p className="mt-3 text-[12px] text-muted" role="status" aria-live="polite">
          {labels.translating} {localeNames[loadingLocale]}…
        </p>
      )}

      {translationFailed && (
        <p
          className="mt-3 rounded-lg border border-accent/25 bg-accent/5 px-4 py-3 text-[12.5px] leading-relaxed text-accent"
          role="alert"
        >
          {labels.translationFailed}
        </p>
      )}

      {bilingual && compareEdition && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{labels.bilingualHint}</p>
      )}

      {!bilingual && selectedEdition && (
        <div
          className="article-body mt-7"
          style={{ fontSize: fontSizes[fontStep] }}
          lang={selected}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(selectedEdition.body) }}
        />
      )}

      {bilingual && compareEdition && selectedEdition && (
        <div className="mt-7 grid gap-8 md:grid-cols-2 md:gap-6">
          <section lang={selected}>
            <p className="mb-2 border-b border-line pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {localeNames[selected]}
            </p>
            <div
              className="article-body"
              style={{ fontSize: fontSizes[fontStep] }}
              lang={selected}
              dangerouslySetInnerHTML={{ __html: renderMarkdown(selectedEdition.body) }}
            />
          </section>
          <section className="md:border-l md:border-line md:pl-6" lang={compareLocale ?? undefined}>
            <p className="mb-2 border-b border-line pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-jade">
              {localeNames[compareLocale as Locale]}
            </p>
            <div
              className="article-body"
              style={{ fontSize: fontSizes[fontStep] }}
              lang={compareLocale ?? undefined}
              dangerouslySetInnerHTML={{ __html: renderMarkdown(compareEdition.body) }}
            />
          </section>
        </div>
      )}
    </div>
  );
}
