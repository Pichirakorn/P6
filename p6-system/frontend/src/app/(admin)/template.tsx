import type { ReactNode } from "react";

// A template, unlike a layout, mounts again whenever the page below it changes, so the
// page's rise-in animation (.page-enter in styles/motion.css) plays on every visit.
// The sidebar and top bar sit in the layout above and stay where they are.
export default function AdminTemplate({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
