import type { ReactNode } from "react";

interface SectionPageProps {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  children?: ReactNode;
}

// Reusable page frame; pages can supply content or show the prepared empty state.
// The sidebar and top bar come from the root layout.
export function SectionPage({
  title,
  description,
  emptyTitle,
  emptyDescription,
  children,
}: SectionPageProps) {
  return (
    <main className="page">
      <header className="page-header">
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      {children ?? (
        <section className="card empty-state">
          <h2>{emptyTitle}</h2>
          <p>{emptyDescription}</p>
          <span>พร้อมเชื่อมต่อกับ API</span>
        </section>
      )}
    </main>
  );
}
