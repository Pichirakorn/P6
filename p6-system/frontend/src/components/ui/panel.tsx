import Link from "next/link";

// "กลับไป ..." link at the top of a panel page.
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className="back-link" href={href}>
      กลับไป {label}
    </Link>
  );
}

// Shown while a page reads its URL (inside Suspense). Same frame as the real panel, so nothing jumps.
// Pages without a back link (e.g. the results page) leave out backHref.
export function PanelFallback({ backHref, backLabel = "" }: { backHref?: string; backLabel?: string }) {
  return (
    <section aria-busy="true" aria-label="กำลังโหลด" className="card panel">
      {backHref && <BackLink href={backHref} label={backLabel} />}
      <div aria-hidden="true" className="skeleton skeleton-title" />
      <div aria-hidden="true" className="skeleton skeleton-text" />
      <div aria-hidden="true" className="skeleton skeleton-block" />
    </section>
  );
}
