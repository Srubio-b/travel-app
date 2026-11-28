"use client";

import { useState } from "react";
import { IconCheck, IconShare } from "@/components/shared/Icons";

type ShareButtonProps = {
  title: string;
  text?: string;
  url: string;
  labels: {
    share: string;
    copied: string;
  };
  className?: string;
};

export function ShareButton({ title, text, url, labels, className = "" }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // Fallback to clipboard when share sheet is dismissed or unsupported
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-colors hover:border-primary/50 hover:text-primary ${className}`}
    >
      {copied ? (
        <>
          <IconCheck className="h-3.5 w-3.5 text-success" />
          <span>{labels.copied}</span>
        </>
      ) : (
        <>
          <IconShare className="h-3.5 w-3.5 text-primary" />
          <span>{labels.share}</span>
        </>
      )}
    </button>
  );
}
