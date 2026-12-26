"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { BackLink } from "@/components/ui/panel";
import { commentCategories, commentCategoryLabels } from "@/lib/issue";
import type { CommentCategory, OpenComment } from "@/types/issue";
import { api } from "@/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { ApiIssue } from "@/types/api";

type Filter = "all" | "uncategorized" | "linked";

interface CommentBoardProps {
  roundId: string;
  roundName: string;
  // Fewer respondents than the minimum: comments stay hidden, as on the results page.
  hidden: { respondents: number; minimum: number } | null;
  comments: OpenComment[];
}

const matches = (comment: OpenComment, filter: Filter) =>
  filter === "all" ||
  (filter === "uncategorized" ? comment.category === "uncategorized" : comment.issueId !== null);

export function CommentBoard({ roundId, roundName, hidden, comments: initial }: CommentBoardProps) {
  const router = useRouter();
  const [comments, setComments] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  // Rows shown for the current filter. Fixed when a chip is pressed, so a row does not vanish
  // the moment its category changes.
  const [shownIds, setShownIds] = useState(() => initial.map((comment) => comment.id));
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const counts: Record<Filter, number> = {
    all: comments.length,
    uncategorized: comments.filter((comment) => matches(comment, "uncategorized")).length,
    linked: comments.filter((comment) => matches(comment, "linked")).length,
  };
  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "ทั้งหมด" },
    { value: "uncategorized", label: "ยังไม่จัดหมวด" },
    { value: "linked", label: "อยู่ในประเด็นแล้ว" },
  ];

  const applyFilter = (value: Filter) => {
    setFilter(value);
    setShownIds(comments.filter((comment) => matches(comment, value)).map((comment) => comment.id));
  };

  const setCategory = async (id: string, category: CommentCategory) => {
    setSaveError(null);
    try {
      await api.patch(`/issues/comments/${id}/category`, { category });
      setComments((list) => list.map((comment) => (comment.id === id ? { ...comment, category } : comment)));
    } catch (error) {
      setSaveError(getApiErrorMessage(error));
    }
  };

  const toggle = (id: string) =>
    setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  const createIssue = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const { data: issue } = await api.post<ApiIssue>("/issues/from-comments", {
        commentIds: selected,
      });
      router.push(`/issues/${issue.id}`);
    } catch (error) {
      setSaveError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const shown = comments.filter((comment) => shownIds.includes(comment.id));

  return (
    <section aria-labelledby="comments-heading" className="card panel comments">
      <header className="panel-head">
        <div>
          <BackLink href={`/responses?round=${encodeURIComponent(roundId)}`} label="ผลสำรวจ" />
          <h1 id="comments-heading">ความเห็นปลายเปิด</h1>
          <p>{roundName}</p>
        </div>
      </header>

      {hidden ? (
        <div className="notice">
          <h2>ยังแสดงความเห็นไม่ได้</h2>
          <p>
            รอบนี้มีผู้ตอบ {hidden.respondents} คน น้อยกว่าขั้นต่ำ {hidden.minimum} คน
            จึงไม่แสดงความเห็น เพื่อไม่ให้ระบุตัวผู้ตอบได้
          </p>
        </div>
      ) : comments.length === 0 ? (
        <p className="table-empty">ยังไม่มีความเห็นในรอบนี้</p>
      ) : (
        <>
          <div aria-label="กรองความเห็น" className="chips" role="group">
            {filters.map((item) => (
              <button
                aria-pressed={filter === item.value}
                className="chip"
                key={item.value}
                onClick={() => applyFilter(item.value)}
                type="button"
              >
                {item.label} {counts[item.value]}
              </button>
            ))}
          </div>

          <ul aria-label="ความเห็น" className="comment-list">
            {shown.map((comment) => {
              const textId = `comment-${comment.id}`;
              return (
                <li className="comment-row" key={comment.id}>
                  <div>
                    <label className="check comment-check">
                      <input
                        checked={selected.includes(comment.id)}
                        className="sr-only"
                        disabled={comment.issueId !== null}
                        onChange={() => toggle(comment.id)}
                        type="checkbox"
                      />
                      <span aria-hidden="true" className="check-box">
                        <Icon name="tick" />
                      </span>
                      <span id={textId}>{comment.text}</span>
                    </label>
                    {comment.issueId && (
                      <p className="comment-issue">
                        อยู่ในประเด็น{" "}
                        <Link
                          className="table-link"
                          href={`/issues/${comment.issueId}`}
                        >
                          {comment.issueTitle ?? comment.issueId}
                        </Link>
                      </p>
                    )}
                  </div>
                  <div className="select select-lg comment-category">
                    <select
                      aria-describedby={textId}
                      aria-label="หมวด"
                      onChange={(event) => void setCategory(comment.id, event.target.value as CommentCategory)}
                      value={comment.category}
                    >
                      {commentCategories.map((category) => (
                        <option key={category} value={category}>
                          {commentCategoryLabels[category]}
                        </option>
                      ))}
                    </select>
                    <Icon name="chevron" />
                  </div>
                </li>
              );
            })}
            {shown.length === 0 && <li className="comment-empty">ไม่มีความเห็นในกลุ่มนี้</li>}
          </ul>

          {selected.length > 0 && (
            <div className="comment-actions form-actions">
              <button className="btn btn-text btn-fill" disabled={saving} onClick={() => void createIssue()} type="button">
                {saving ? "กำลังบันทึก..." : `สร้างประเด็นจาก ${selected.length} ความเห็น`}
              </button>
              <button className="btn btn-text btn-quiet" onClick={() => setSelected([])} type="button">
                ยกเลิกการเลือก
              </button>
            </div>
          )}

        </>
      )}
      {saveError && <p className="respond-alert" role="alert">{saveError}</p>}
    </section>
  );
}
