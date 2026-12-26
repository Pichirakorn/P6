import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { IssueList } from "@/components/issues/issue-list";
import { PanelFallback } from "@/components/ui/panel";
import { summarizeIssue } from "@/lib/issue";
import { getApiData } from "@/services/api";
import type { ApiIssue } from "@/types/api";

export default function IssuesPage() {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback />}>
        <IssuesListContent />
      </Suspense>
    </main>
  );
}

async function IssuesListContent() {
  await connection();
  const issues = (await getApiData<ApiIssue[]>("/issues")).map(summarizeIssue);
  const ready = issues.filter((issue) => issue.status === "approved").length;
  return (
    <section aria-labelledby="issues-heading" className="card panel">
      <header className="panel-head">
        <div>
          <h1 id="issues-heading">ประเด็น</h1>
          <p>ปัญหาและความต้องการที่คัดจากผลสำรวจ</p>
        </div>
        <div className="panel-actions">
          <Link className="btn btn-text btn-fill" href="/issues/send">
            ส่งต่อ P1/P2 ({ready})
          </Link>
        </div>
      </header>
      <IssueList issues={issues} />
    </section>
  );
}
