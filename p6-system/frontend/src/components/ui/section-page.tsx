import type { ReactNode } from "react";
import { ModuleLayout } from "@/components/layout/module-layout";

interface SectionPageProps {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  children?: ReactNode;
}

// Reusable page frame; pages can supply content or show the prepared empty state.
export function SectionPage({
  title,
  description,
  emptyTitle,
  emptyDescription,
  children,
}: SectionPageProps) {
  return (
    <ModuleLayout>
      <main className="module-page">
        <header className="module-page-header">
          <div>
            <p className="module-eyebrow">P6 · ระบบข้อมูลสะท้อนกลับ</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </header>
        {children ?? (
          <section className="module-empty-state">
            <h2>{emptyTitle}</h2>
            <p>{emptyDescription}</p>
            <span>พร้อมเชื่อมต่อกับ API</span>
          </section>
        )}
      </main>
    </ModuleLayout>
  );
}
