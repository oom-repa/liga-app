"use client";

import { useState } from "react";

/** Sdílení odkazu (systémové sdílení v mobilu, jinak zkopírování do schránky). */
export function ShareButton({ url, title, text, className = "btn-primary py-2.5 text-base" }: { url: string; title: string; text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const absolute = () => new URL(url, window.location.origin).toString();

  async function share() {
    const link = absolute();
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: link });
        return;
      } catch {
        // zrušené sdílení → zkusit schránku
      }
    }
    await navigator.clipboard?.writeText(`${text} ${link}`).catch(() => {});
    setCopied(true);
  }

  return (
    <button type="button" onClick={share} className={className}>
      {copied ? "Odkaz zkopírován – vložte ho do týmového chatu" : "Sdílet výsledek"}
    </button>
  );
}
