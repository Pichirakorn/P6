"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FormField } from "@/components/forms/form-field";
import { Icon } from "@/components/ui/icon";
import { BackLink } from "@/components/ui/panel";
import { ScoreMeter } from "@/components/ui/score-meter";
import { issueKindLabels, issueStatusLabels, issueTargets } from "@/lib/issue";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/services/api";
import type { Issue, IssueKind } from "@/types/issue";
import type { ApiIssue } from "@/types/api";
import { IssueStatusLabel } from "./issue-status";

export interface IssueEvidence {
  roundName: string;
  // Rating questions of the evidence round, with their results.
  questions: { id: string; text: string; average: number | null; answered: number; levels: number }[];
  comments: string[];
}

interface IssueDetailProps {
  issue: Issue;
  evidence: IssueEvidence;
  categories: Record<IssueKind, string[]>;
}

type Field = "title" | "recommendation";
const fieldIds: Record<Field, string> = { title: "issue-title", recommendation: "issue-recommendation" };
const kinds: IssueKind[] = ["issue", "need"];
// Issue detail (Figma 12). A draft can be edited and approved. Once approved it is locked.
export function IssueDetail({ issue, evidence, categories }: IssueDetailProps) {
  const [saved, setSaved] = useState(issue);
  const [title, setTitle] = useState(issue.title);
  const [kind, setKind] = useState(issue.kind);
  const [category, setCategory] = useState(issue.category);
  const [recommendation, setRecommendation] = useState(issue.recommendation);
  const [questionId, setQuestionId] = useState(issue.evidence.questionId ?? "");
  // CI code of the version before this draft, so it stays visible after "แก้เป็นรุ่นใหม่".
  const [previousCi, setPreviousCi] = useState<{ version: number; code: string; status: string } | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const locked = saved.status !== "draft";
  const target = issueTargets[kind];
  const errors: Partial<Record<Field, string>> = {
    title: title.trim() ? undefined : "ใส่ชื่อประเด็น",
    recommendation: recommendation.trim() ? undefined : "ใส่ข้อเสนอแนะก่อนรับรอง",
  };
  const error = (field: Field) => (attempted ? errors[field] : undefined);
  const question = evidence.questions.find((item) => item.id === questionId);

  const changeKind = (next: IssueKind) => {
    setKind(next);
    if (!categories[next].includes(category)) setCategory(categories[next][0]);
  };

  const approve = async () => {
    setAttempted(true);
    const invalid = (Object.keys(fieldIds) as Field[]).find((field) => errors[field]);
    if (invalid) {
      document.getElementById(fieldIds[invalid])?.focus();
      return;
    }
    if (!questionId && evidence.comments.length === 0) {
      setSaveError("เลือกคะแนนหรือแนบความเห็นเป็นหลักฐานก่อนรับรอง");
      return;
    }
    if (!window.confirm(`รับรองประเด็น “${title.trim()}” รุ่น ${saved.version}? หลังรับรองจะแก้ได้โดยสร้างรุ่นใหม่เท่านั้น`)) {
      return;
    }
    const approverName = window.prompt("ชื่อผู้รับรอง (โหมดพัฒนา; ยังไม่ตรวจสอบตัวตน)")?.trim();
    if (!approverName) return;
    setSaving(true);
    setSaveError(null);
    try {
      const { data: draft } = await api.put<ApiIssue>(`/issues/${saved.id}`, {
        title: title.trim(),
        kind,
        category,
        recommendation: recommendation.trim(),
        questionId: questionId || null,
      });
      const { data: approved } = await api.post<ApiIssue>(`/issues/${draft.id}/approve`, { approverName });
      setSaved(approved);
      setTitle(approved.title);
      setRecommendation(approved.recommendation);
      setQuestionId(approved.evidence.questionId ?? "");
      pendingFocus.current = "issue-send";
    } catch (error) {
      setSaveError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const startNewVersion = async () => {
    const next = saved.version + 1;
    if (!window.confirm(`สร้างรุ่น ${next} เป็นร่าง? รุ่น ${saved.version} ที่รับรองแล้วยังอยู่ตามเดิม`)) return;
    setSaving(true);
    setSaveError(null);
    try {
      const { data: draft } = await api.post<ApiIssue>(`/issues/${saved.id}/versions`);
      if (saved.ci) setPreviousCi({ version: saved.version, ...saved.ci });
      setSaved(draft);
      setTitle(draft.title);
      setKind(draft.kind);
      setCategory(draft.category);
      setRecommendation(draft.recommendation);
      setQuestionId(draft.evidence.questionId ?? "");
      setAttempted(false);
      pendingFocus.current = fieldIds.title;
    } catch (error) {
      setSaveError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const statusText = `${issueStatusLabels[saved.status]} รุ่น ${saved.version}${
    saved.approvedBy ? `, รับรองโดย${saved.approvedBy}` : ""
  }`;

  let note: { main: ReactNode; hint: string };
  if (saved.ci) {
    note = {
      main: (
        <>
          <strong>{saved.ci.code}</strong> {saved.ci.status}
        </>
      ),
      hint: `${target} เป็นผู้ดูแลและปิด CI หน้านี้แสดงสถานะเท่านั้น`,
    };
  } else if (saved.status === "sent") {
    note = { main: "ส่งแล้ว รอรหัส CI", hint: `${target} จะส่งรหัส CI กลับมาเมื่อรับเรื่อง` };
  } else if (saved.status === "approved") {
    note = { main: "ยังไม่ได้ส่ง", hint: `รับรองแล้ว ส่งต่อให้ ${target} ได้ที่หน้าส่งต่อ P1/P2` };
  } else {
    note = {
      main: previousCi ? (
        <>
          รุ่น {previousCi.version}: <strong>{previousCi.code}</strong> {previousCi.status}
        </>
      ) : (
        "ยังไม่ได้ส่ง"
      ),
      hint: `รุ่น ${saved.version} ยังเป็นร่าง รับรองแล้วจึงส่งต่อให้ ${target} ได้`,
    };
  }

  const describedBy = (field: Field) => (error(field) ? `${fieldIds[field]}-error` : undefined);

  return (
    <section aria-labelledby="issue-heading" className="card panel issue">
      <header className="panel-head">
        <div>
          <BackLink href="/issues" label="รายการประเด็น" />
          <h1 id="issue-heading">{saved.title}</h1>
          <div className="round-state" role="status">
            <IssueStatusLabel label={statusText} status={saved.status} />
          </div>
        </div>
        <div className="panel-actions">
          {saved.status === "draft" ? (
            <button className="btn btn-text btn-fill" disabled={saving} id="issue-approve" onClick={approve} type="button">
              {saving ? "กำลังบันทึก..." : "รับรองประเด็น"}
            </button>
          ) : (
            <button className="btn btn-text" disabled={saving} id="issue-new-version" onClick={startNewVersion} type="button">
              {saving ? "กำลังบันทึก..." : "แก้เป็นรุ่นใหม่"}
            </button>
          )}
          {saved.status === "approved" && (
            <Link className="btn btn-text btn-fill" href="/issues/send" id="issue-send">
              ส่งต่อ P1/P2
            </Link>
          )}
        </div>
      </header>
      {saveError && <p className="respond-alert" role="alert">{saveError}</p>}

      <div className="detail-grid">
        <div>
          <div className="issue-form">
            <FormField error={error("title")} id={fieldIds.title} label="ชื่อประเด็น">
              <input
                aria-describedby={describedBy("title")}
                aria-invalid={error("title") ? true : undefined}
                className="input"
                disabled={locked}
                id={fieldIds.title}
                onChange={(event) => setTitle(event.target.value)}
                value={title}
              />
            </FormField>

            <div className="form-row">
              <FormField id="issue-kind" label="ประเภท">
                <div className="select select-lg">
                  <select
                    disabled={locked}
                    id="issue-kind"
                    onChange={(event) => changeKind(event.target.value as IssueKind)}
                    value={kind}
                  >
                    {kinds.map((item) => (
                      <option key={item} value={item}>
                        {issueKindLabels[item]}
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron" />
                </div>
              </FormField>
              <FormField id="issue-category" label="หมวด">
                <div className="select select-lg">
                  <select
                    disabled={locked}
                    id="issue-category"
                    onChange={(event) => setCategory(event.target.value)}
                    value={category}
                  >
                    {categories[kind].map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron" />
                </div>
              </FormField>
            </div>

            <FormField error={error("recommendation")} id={fieldIds.recommendation} label="ข้อเสนอแนะ">
              <textarea
                aria-describedby={describedBy("recommendation")}
                aria-invalid={error("recommendation") ? true : undefined}
                className="input textarea"
                disabled={locked}
                id={fieldIds.recommendation}
                onChange={(event) => setRecommendation(event.target.value)}
                value={recommendation}
              />
            </FormField>
          </div>

          <section aria-labelledby="issue-evidence-heading" className="issue-evidence">
            <h2 className="section-title" id="issue-evidence-heading">
              หลักฐานจาก {evidence.roundName}
            </h2>
            <FormField id="issue-question" label="คะแนนที่เกี่ยวข้อง">
              <div className="select select-lg">
                <select
                  disabled={locked}
                  id="issue-question"
                  onChange={(event) => setQuestionId(event.target.value)}
                  value={questionId}
                >
                  <option value="">ไม่ระบุ</option>
                  {evidence.questions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.text}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </div>
            </FormField>
            {question && question.average !== null && (
              <p className="issue-score">
                <ScoreMeter max={question.levels} value={question.average} />
                <strong>{question.average.toFixed(2)}</strong>
                <span>ตอบ {question.answered} คน</span>
              </p>
            )}

            <div className="table-scroll">
              <table className="table issue-comments">
                <thead>
                  <tr>
                    <th scope="col">ความเห็น</th>
                  </tr>
                </thead>
                <tbody>
                  {evidence.comments.map((comment) => (
                    <tr key={comment}>
                      <td>{comment}</td>
                    </tr>
                  ))}
                  {evidence.comments.length === 0 && (
                    <tr>
                      <td className="table-empty">ยังไม่มีความเห็นที่ใช้เป็นหลักฐาน</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside aria-labelledby="issue-note-heading" className="side-note">
          <h2 id="issue-note-heading">สถานะจากระบบหลัก</h2>
          <p>{note.main}</p>
          <small>{note.hint}</small>
        </aside>
      </div>
    </section>
  );
}
