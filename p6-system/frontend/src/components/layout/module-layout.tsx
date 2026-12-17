"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Shared navigation for the feature pages that use the module layout.
const links = [
  ["ภาพรวม", "/dashboard"],
  ["แบบสำรวจ", "/surveys"],
  ["คำตอบ", "/responses"],
  ["ประเด็น", "/issues"],
  ["รายงาน", "/reports"],
] as const;

// usePathname marks the current destination so it can be highlighted in the menu.
export function ModuleLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="module-layout">
      <header className="module-topbar">
        <Link className="module-brand" href="/dashboard">P6 · ข้อมูลสะท้อนกลับ</Link>
        <nav aria-label="เมนูหลัก">
          {links.map(([label, href]) => (
            <Link
              aria-current={pathname === href ? "page" : undefined}
              className={pathname === href ? "selected" : ""}
              href={href}
              key={href}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
