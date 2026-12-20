import Link from "next/link";
import { IssueList } from "@/components/issues/issue-list";
import { summarizeIssue } from "@/lib/issue";
import { issuesMock } from "@/mocks/issues";

// Issue list (Figma frame 11). Uses sample data until the API is connected.
export default function IssuesPage() {
  const ready = issuesMock.filter((issue) => issue.status === "approved").length;

  return (
    <main className="page">
      <section aria-labelledby="issues-heading" className="card panel">
        <header className="panel-head">
          <div>
            <h1 id="issues-heading">ประเด็น</h1>
            <p>ปัญหาและความต้องการที่คัดจากผลสำรวจ ก่อนส่งให้ระบบหลัก</p>
          </div>
          <div className="panel-actions">
            <Link className="btn btn-text btn-fill" href="/issues/send">
              ส่งต่อ P1/P2 ({ready})
            </Link>
          </div>
        </header>
        <IssueList issues={issuesMock.map(summarizeIssue)} />
      </section>
    </main>
  );
}
