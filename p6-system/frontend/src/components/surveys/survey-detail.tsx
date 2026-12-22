"use client";

import Link from "next/link";
import { useState } from "react";
import { describeQuestionType } from "@/lib/survey";
import type { Survey } from "@/types/survey";
import { BackLink } from "@/components/ui/panel";
import { SurveyStatus } from "./survey-parts";

// Survey detail (Figma 03): questions of the version being viewed, and every version.
export function SurveyDetail({ survey }: { survey: Survey }) {
  const latest = survey.versions[0];
  const [viewing, setViewing] = useState(latest.number);
  const version = survey.versions.find((item) => item.number === viewing) ?? latest;

  const hasDraft = latest.status === "draft";
  // A round needs a version that is no longer a draft.
  const canCreateRound = survey.versions.some((item) => item.status !== "draft");

  return (
    <section aria-labelledby="survey-heading" className="card panel">
      <header className="panel-head">
        <div>
          <BackLink href="/surveys" label="รายการแบบสำรวจ" />
          <h1 id="survey-heading">{survey.title}</h1>
          {survey.description && <p>{survey.description}</p>}
        </div>
        <div className="panel-actions">
          <Link className="btn btn-text" href={`/surveys/${survey.id}/edit`}>
            {hasDraft ? `แก้ไขร่างรุ่น ${latest.number}` : "สร้างรุ่นใหม่"}
          </Link>
          {canCreateRound ? (
            <Link className="btn btn-text btn-fill" href={`/rounds/new?survey=${survey.id}`}>
              สร้างรอบสำรวจ
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="btn btn-text btn-fill is-disabled"
              title="ต้องยืนยันรุ่นก่อนจึงจะสร้างรอบสำรวจได้"
            >
              สร้างรอบสำรวจ
            </span>
          )}
        </div>
      </header>

      <div className="detail-grid">
        <section aria-labelledby="questions-heading">
          <h2 aria-live="polite" className="section-title" id="questions-heading">
            คำถามในรุ่น {version.number}
          </h2>
          <div className="table-scroll">
            <table className="table questions-table">
              <thead>
                <tr>
                  <th scope="col">คำถาม</th>
                  <th scope="col">ชนิด</th>
                  <th scope="col">ต้องตอบ</th>
                </tr>
              </thead>
              <tbody>
                {version.questions.map((question, index) => (
                  <tr key={question.id}>
                    <td>
                      {index + 1}. {question.text || "ยังไม่ได้ใส่คำถาม"}
                    </td>
                    <td>{describeQuestionType(question)}</td>
                    <td>{question.required ? "ใช่" : "ไม่"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="versions-heading">
          <h2 className="section-title" id="versions-heading">
            รุ่นทั้งหมด
          </h2>
          <div className="table-scroll">
            <table className="table versions-table">
              <thead>
                <tr>
                  <th scope="col">รุ่น</th>
                  <th scope="col">สถานะ</th>
                  <th scope="col">ใช้ในรอบ</th>
                </tr>
              </thead>
              <tbody>
                {survey.versions.map((item) => {
                  const current = item.number === version.number;
                  return (
                    <tr key={item.number}>
                      <td>
                        {/* The button stays in place when pressed, so keyboard focus is kept. */}
                        <button
                          aria-pressed={current}
                          className="link-btn version-btn"
                          onClick={() => setViewing(item.number)}
                          type="button"
                        >
                          รุ่น {item.number}
                          {current && " (กำลังดู)"}
                        </button>
                      </td>
                      <td>
                        <SurveyStatus status={item.status} />
                      </td>
                      <td>{item.roundsUsed} รอบ</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>
  );
}
