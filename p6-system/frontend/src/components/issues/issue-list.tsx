"use client";

import Link from "next/link";
import { useState } from "react";
import { issueKindLabels, issueStatusLabels } from "@/lib/issue";
import type { IssueStatus, IssueSummary } from "@/types/issue";
import { IssueStatusLabel } from "./issue-status";

type Filter = "all" | IssueStatus;

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "draft", label: issueStatusLabels.draft },
  { value: "approved", label: issueStatusLabels.approved },
  { value: "sent", label: issueStatusLabels.sent },
  { value: "ci", label: issueStatusLabels.ci },
];

// Status chips and issue table (Figma 11). Filtering happens in the browser, as on the round list.
export function IssueList({ issues }: { issues: IssueSummary[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = filter === "all" ? issues : issues.filter((issue) => issue.status === filter);

  return (
    <div className="issue-list">
      <div aria-label="กรองตามสถานะ" className="chips" role="group">
        {filters.map((item) => (
          <button
            aria-pressed={filter === item.value}
            className="chip"
            key={item.value}
            onClick={() => setFilter(item.value)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">
        {filter === "all" ? "" : `พบ ${shown.length} ประเด็น`}
      </p>

      <div className="table-scroll">
        <table className="table issue-table-list">
          <caption className="sr-only">รายการประเด็น</caption>
          <thead>
            <tr>
              <th scope="col">ประเด็น</th>
              <th scope="col">ประเภท</th>
              <th scope="col">หมวด</th>
              <th scope="col">สถานะ</th>
              <th scope="col">รหัส CI</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((issue) => (
              <tr key={issue.id}>
                <td>
                  <Link className="table-link" href={`/issues/${issue.id}`}>
                    {issue.title}
                  </Link>
                </td>
                <td>{issueKindLabels[issue.kind]}</td>
                <td>{issue.category}</td>
                <td>
                  <IssueStatusLabel status={issue.status} />
                </td>
                <td>{issue.ciCode ?? "ไม่ใช้"}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td className="table-empty" colSpan={5}>
                  ไม่มีประเด็นที่สถานะ “{filters.find((item) => item.value === filter)?.label}”
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
