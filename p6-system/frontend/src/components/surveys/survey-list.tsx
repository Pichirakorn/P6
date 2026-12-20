"use client";

import Link from "next/link";
import { useState } from "react";
import type { SurveySummary } from "@/types/survey";
import { SurveyStatus } from "./survey-parts";

// Search box and survey table (Figma 02). Filtering happens in the browser.
export function SurveyList({ surveys }: { surveys: SurveySummary[] }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const shown = term ? surveys.filter((survey) => survey.title.toLowerCase().includes(term)) : surveys;

  return (
    <div className="survey-list">
      <label className="field-label" htmlFor="survey-search">
        ค้นหาชื่อแบบสำรวจ
      </label>
      <input
        className="input survey-search"
        id="survey-search"
        onChange={(event) => setQuery(event.target.value)}
        type="search"
        value={query}
      />
      <p aria-live="polite" className="sr-only">
        {term ? `พบ ${shown.length} แบบสำรวจ` : ""}
      </p>

      <div className="table-scroll">
        <table className="table survey-table">
          <caption className="sr-only">รายการแบบสำรวจ</caption>
          <thead>
            <tr>
              <th scope="col">ชื่อ</th>
              <th scope="col">รุ่น</th>
              <th scope="col">คำถาม</th>
              <th scope="col">สถานะ</th>
              <th scope="col">ใช้ในรอบ</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((survey) => (
              <tr key={survey.id}>
                <td>
                  <Link className="table-link" href={survey.href}>
                    {survey.title}
                  </Link>
                </td>
                <td>{survey.version}</td>
                <td>{survey.questionCount} ข้อ</td>
                <td>
                  <SurveyStatus status={survey.status} />
                </td>
                <td>{survey.roundsUsed} รอบ</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td className="table-empty" colSpan={5}>
                  ไม่พบแบบสำรวจที่ชื่อมีคำว่า “{query.trim()}”
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
