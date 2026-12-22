import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

// Admin screens share the sidebar and top bar. The login page (/login) and the
// respondent page (/s/...) sit outside this group, so they render without them.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
