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

  useEffect(() => {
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
      </div>

      {bilingual && other && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{labels.bilingualHint}</p>
      )}

      {!bilingual && (
        <div
          className="article-body mt-7"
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
              lang={other.lang}
              dangerouslySetInnerHTML={{ __html: other.html }}
            />
          </section>
        </div>
      )}
    </div>
  );
}
