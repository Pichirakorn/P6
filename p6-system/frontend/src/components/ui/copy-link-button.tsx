"use client";

import { useState } from "react";
import { Icon } from "./icon";

// Copies a link and shows "คัดลอกแล้ว" for a moment.
// Without className it is the icon tile used on the dashboard; with className it is a plain text button.
export function CopyLinkButton({ path, className }: { path: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked by the browser; the button simply stays as it was.
    }
  };

  const label = <span aria-live="polite">{copied ? "คัดลอกแล้ว" : "คัดลอกลิงก์"}</span>;

  if (className) {
    return (
      <button className={className} onClick={copy} type="button">
        {label}
      </button>
    );
  }

  return (
    <button className="round-action" onClick={copy} type="button">
      <span className="round-action-icon">
        <Icon name="link" />
      </span>
      {label}
    </button>
  );
}
