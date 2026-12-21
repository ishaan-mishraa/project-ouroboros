"use client";

import { useState } from "react";

/** Opens the phone's own share sheet, or copies the link where there is none. */
export function Share({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      if ((e as Error).name !== "AbortError") window.prompt("Copy this link", url);
    }
  };
  return <button type="button" className="button" onClick={share}>{copied ? "Copied, now paste it" : label}</button>;
}
