"use client";

import { useEffect, useState } from "react";
import { htmlLang, type Locale } from "@/lib/i18n";

type Labels = {
  listen: string;
  stop: string;
  bilingual: string;
  bilingualHint: string;
};

/**
 * Reader tools that run entirely in the browser: read-aloud via the Web Speech
 * API, and a two-language reading mode for families and language learners.
 */
export default function ArticleTools({
  primaryHtml,
  primaryLang,
  primaryLabel,
  other,
  plainText,
  labels,
}: {
  primaryHtml: string;
  primaryLang: Locale;
  primaryLabel: string;
  other: { html: string; lang: Locale; label: string } | null;
  plainText: string;
  labels: Labels;
}) {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  const [bilingual, setBilingual] = useState(false);
  const [fontStep, setFontStep] = useState(1);
  const fontSizes = ["1rem", "1.0625rem", "1.25rem"] as const;

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem("setu-article-font"));
      if (Number.isInteger(saved) && saved >= 0 && saved <= 2) setFontStep(saved);
    } catch {
      // storage unavailable (private mode) — keep the default size
    }
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleSpeech = () => {
    if (!supported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.lang = htmlLang[primaryLang];
    utterance.rate = 1;

    const base = htmlLang[primaryLang].split("-")[0];
    const voice = window.speechSynthesis
      .getVoices()
      .find((candidate) => candidate.lang.toLowerCase().startsWith(base));
    if (voice) utterance.voice = voice;

    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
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
    primaryLang === "ne" ? "अक्षर आकार" : primaryLang === "de" ? "Schriftgröße" : "Text size";

  const buttonClass =
    "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent";

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {supported && (
          <button type="button" onClick={toggleSpeech} className={buttonClass} aria-pressed={speaking}>
            <span aria-hidden="true">{speaking ? "■" : "▶"}</span>
            {speaking ? labels.stop : labels.listen}
          </button>
        )}

        {other && (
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

      {bilingual && other && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{labels.bilingualHint}</p>
      )}

      {!bilingual && (
        <div
          className="article-body mt-7"
          style={{ fontSize: fontSizes[fontStep] }}
          lang={primaryLang}
          dangerouslySetInnerHTML={{ __html: primaryHtml }}
        />
      )}

      {bilingual && other && (
        <div className="mt-7 grid gap-8 md:grid-cols-2 md:gap-6">
          <section>
            <p className="mb-2 border-b border-line pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {primaryLabel}
            </p>
            <div
              className="article-body"
              style={{ fontSize: fontSizes[fontStep] }}
              lang={primaryLang}
              dangerouslySetInnerHTML={{ __html: primaryHtml }}
            />
          </section>
          <section className="md:border-l md:border-line md:pl-6">
            <p className="mb-2 border-b border-line pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-jade">
              {other.label}
            </p>
            <div
              className="article-body"
              style={{ fontSize: fontSizes[fontStep] }}
              lang={other.lang}
              dangerouslySetInnerHTML={{ __html: other.html }}
            />
          </section>
        </div>
      )}
    </div>
  );
}
