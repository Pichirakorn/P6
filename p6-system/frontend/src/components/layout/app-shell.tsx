"use client";

import { Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { getApiData } from "@/services/api";
import type { ApiIssue, ApiSurvey, DashboardData, PreviewNavigationCounts } from "@/types/api";
import { roleNames } from "@/mocks/settings";
import { useTheme } from "@/hooks/use-theme";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

const reviewRoles = ["ทุกเมนู (สำหรับรีวิว)", ...roleNames];

// Sidebar + top bar around every page. It lives in the root layout,
// so the theme and role stay the same while moving between pages.
export function AppShell({ children }: { children: ReactNode }) {
  const { dark, setDark, toggleTheme } = useTheme();
  const [role, setRole] = useState(reviewRoles[0]);
  const [navigationCounts, setNavigationCounts] = useState<PreviewNavigationCounts | null>(null);
  const [navigationError, setNavigationError] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getApiData<DashboardData>("/analytics/dashboard"),
      getApiData<ApiIssue[]>("/issues"),
      getApiData<ApiSurvey[]>("/surveys"),
    ])
      .then(([dashboard, issues, surveys]) => {
        if (!active) return;
        const uncategorizedComments =
          dashboard.commentCategories.find((category) => category.category === "uncategorized")?.count ?? 0;
        const draftIssues = issues.filter((issue) => issue.status === "draft").length;
        const readyToSend = issues.filter((issue) => issue.status === "approved").length;
        const draftSurveys = surveys.filter((survey) => survey.versions[0]?.status === "draft").length;
        setNavigationCounts({
          uncategorizedComments,
          readyToSend,
          pendingTasks: uncategorizedComments + draftIssues + readyToSend + draftSurveys,
        });
      })
      .catch(() => {
        if (active) setNavigationError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <Suspense fallback={<aside aria-hidden="true" className="sidebar" />}>
        <Sidebar
          dark={dark}
          navigationCounts={navigationCounts}
          navigationError={navigationError}
          onRoleChange={setRole}
          onThemeChange={setDark}
          role={role}
        />
      </Suspense>
      <div className="app-main">
        <Topbar
          dark={dark}
          onToggleTheme={toggleTheme}
          pendingTaskCount={navigationCounts?.pendingTasks ?? null}
          role={role}
        />
        {children}
      </div>
    </div>
  );
}
