"use client";

import { useState, type ReactNode } from "react";
import { useTheme } from "@/hooks/use-theme";
import { reviewRoles, Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

// Sidebar + top bar around every page. It lives in the root layout,
// so the theme and role stay the same while moving between pages.
export function AppShell({ children }: { children: ReactNode }) {
  const { dark, setDark, toggleTheme } = useTheme();
  const [role, setRole] = useState(reviewRoles[0]);

  return (
    <div className="app-shell">
      <Sidebar dark={dark} onThemeChange={setDark} role={role} onRoleChange={setRole} />
      <div className="app-main">
        <Topbar dark={dark} onToggleTheme={toggleTheme} role={role} />
        {children}
      </div>
    </div>
  );
}
