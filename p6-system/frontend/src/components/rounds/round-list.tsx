"use client";

import Link from "next/link";
import { useState } from "react";
import { roundStatusLabels } from "@/lib/round";
import type { RoundStatus as Status, RoundSummary } from "@/types/round";
import { RoundStatus } from "./round-status";

type Filter = "all" | Status;

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "draft", label: roundStatusLabels.draft },
  { value: "open", label: roundStatusLabels.open },
  { value: "closed", label: roundStatusLabels.closed },
];

// Status chips and round table (Figma 05). Filtering happens in the browser.
export function RoundList({ rounds }: { rounds: RoundSummary[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = filter === "all" ? rounds : rounds.filter((round) => round.status === filter);

  return (
    <div className="round-list">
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
        {filter === "all" ? "" : `พบ ${shown.length} รอบ`}
      </p>

      <div className="table-scroll">
        <table className="table round-table">
          <caption className="sr-only">รายการรอบสำรวจ</caption>
          <thead>
            <tr>
              <th scope="col">ชื่อรอบ</th>
              <th scope="col">กลุ่มผู้ตอบ</th>
              <th scope="col">ช่วงเวลา</th>
              <th scope="col">คำตอบ</th>
              <th scope="col">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((round) => (
              <tr key={round.id}>
                <td>
                  <Link className="table-link" href={`/rounds/${round.id}`}>
                    {round.name}
                  </Link>
                </td>
                <td>{round.group}</td>
                <td>{round.period}</td>
                <td>{round.responses}</td>
                <td>
                  <RoundStatus status={round.status} />
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td className="table-empty" colSpan={5}>
                  ไม่มีรอบที่สถานะ “{filters.find((item) => item.value === filter)?.label}”
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
