"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/hooks/use-theme";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/services/api";
import type { DashboardData } from "@/types/api";

type IconName = "grid" | "folder" | "chart" | "flag" | "report" | "moon" | "sun";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>,
    chart: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>,
    flag: <path d="M5 21V4m0 1h11l-2 4 2 4H5"/>,
    report: <><path d="M6 2h9l4 4v16H6Z"/><path d="M15 2v5h5M9 12h7M9 16h7"/></>,
    moon: <path d="M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

const navItems: [IconName, string, string][] = [
  ["grid", "ภาพรวม", "/dashboard"],
  ["folder", "แบบสำรวจ", "/surveys"],
  ["chart", "คำตอบ", "/responses"],
  ["flag", "ประเด็น", "/issues"],
  ["report", "รายงาน", "/reports"],
];

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString() : "ไม่ระบุ";
}

function formatStatus(status: string): string {
  const labels: Record<string, string> = {
    DRAFT: "ฉบับร่าง",
    OPEN: "กำลังเปิดรับ",
    CLOSED: "ปิดแล้ว",
    APPROVED: "รับรองแล้ว",
    SENT: "ส่งต่อแล้ว",
    CI_LINKED: "เชื่อมโยงแล้ว",
  };
  return labels[status] ?? status;
}

export default function DashboardPage() {
  const pathname = usePathname();
  const { dark, toggleTheme } = useTheme();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Load the summary from the backend; cancel the request if this page unmounts.
  useEffect(() => {
    const controller = new AbortController();

    api
      .get<DashboardData>("/analytics/dashboard", { signal: controller.signal })
      .then(({ data }) => setDashboard(data))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const currentRound = dashboard?.currentRound ?? null;
  const scoredQuestions =
    currentRound?.questions.filter((question) => question.averageScore !== null) ?? [];
  const maxQuestionScore = Math.max(
    1,
    ...scoredQuestions.map((question) => question.averageScore ?? 0),
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <div className="brand-mark">P6</div>
            <div><strong>ข้อมูลสะท้อนกลับ</strong><span>ระบบจัดการแบบสำรวจ</span></div>
          </div>
          <nav className="nav" aria-label="เมนูหลัก">
            {navItems.map(([icon, label, href]) => (
              <Link
                aria-current={pathname === href ? "page" : undefined}
                className={`nav-item ${pathname === href ? "active" : ""}`}
                href={href}
                key={href}
              >
                <Icon name={icon} size={17}/><span>{label}</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">P6</div>
            <div><strong>ฐานข้อมูล</strong><span>สรุปจากรายการที่บันทึกไว้</span></div>
          </div>
          <div className="sidebar-actions">
            <button onClick={toggleTheme} aria-label="เปลี่ยนธีม">
              <Icon name={dark ? "sun" : "moon"} size={16}/>
              <span>{dark ? "ธีมสว่าง" : "ธีมมืด"}</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <strong>{currentRound?.surveyTitle ?? "ภาพรวมข้อมูล"}</strong>
          <button className="icon-button" onClick={toggleTheme} aria-label="เปลี่ยนธีม">
            <Icon name={dark ? "sun" : "moon"} size={18}/>
          </button>
        </header>

        <div className="dashboard">
          {loading && (
            <div className="module-empty-state" role="status">กำลังโหลดข้อมูลจากฐานข้อมูล…</div>
          )}

          {error && (
            <section className="module-empty-state" role="alert">
              <h2>โหลดข้อมูลจากฐานข้อมูลไม่สำเร็จ</h2>
              <p>{error}</p>
              <button onClick={() => {
                setDashboard(null);
                setError(null);
                setLoading(true);
                setReloadKey((key) => key + 1);
              }}>
                ลองอีกครั้ง
              </button>
            </section>
          )}

          {dashboard && (
            <>
              <div className="title-row">
                <div>
                  <span className="role-badge">ข้อมูลจากฐานข้อมูล</span>
                  <h1>{currentRound?.surveyTitle ?? "ยังไม่มีรอบสำรวจ"}</h1>
                  <p>
                    {currentRound
                      ? `${currentRound.respondentGroup} · ${formatStatus(currentRound.status)}`
                      : "เพิ่มแบบสำรวจและรอบสำรวจเพื่อเริ่มแสดงผล"}
                  </p>
                </div>
              </div>

              <div className="summary-strip" aria-label="สรุปผลจากฐานข้อมูล">
                <div><span>คำตอบในรอบล่าสุด</span><strong>{currentRound?.responseCount ?? 0} รายการ</strong></div>
                <div><span>คำตอบที่จำเป็นซึ่งขาด</span><strong>{currentRound?.missingRequiredAnswers ?? 0} รายการ</strong></div>
                <div><span>ผู้ได้รับเชิญ</span><strong>{currentRound?.invitedCount ?? "ไม่ระบุ"}</strong></div>
                <div>
                  <span>คะแนนเฉลี่ยของคำตอบที่มีคะแนน</span>
                  <strong>{currentRound?.averageScore === null || !currentRound ? "—" : currentRound.averageScore.toFixed(2)}</strong>
                </div>
              </div>

              <div className="content-grid">
                <div className="left-column">
                  <div className="top-cards">
                    <Card className="score-card">
                      <div className="score-row">
                        <strong>
                          {currentRound?.averageScore === null || !currentRound
                            ? "—"
                            : currentRound.averageScore.toFixed(2)}
                        </strong>
                        <span>คะแนนเฉลี่ย</span>
                      </div>
                      <p>ค่าเฉลี่ยจากคำตอบที่มีคะแนนในรอบล่าสุด</p>
                      <div className="bar-chart">
                        {scoredQuestions.length === 0 && <p>ไม่มีคำตอบแบบให้คะแนน</p>}
                        {scoredQuestions.map((question) => (
                          <div className="bar-group" key={question.id}>
                            <b>{question.averageScore?.toFixed(2)}</b>
                            <div
                              className="bar"
                              style={{
                                height: `${((question.averageScore ?? 0) / maxQuestionScore) * 88}px`,
                              }}
                            />
                            <span><em>{question.code}</em><em>{question.text}</em></span>
                          </div>
                        ))}
                      </div>
                    </Card>

                    <div className="metric-column">
                      <Card className="metric-card">
                        <p>คำตอบทั้งหมด</p>
                        <strong>{dashboard.totals.responses}</strong>
                        <span>ทุกแบบสำรวจและทุกรอบ</span>
                      </Card>
                      <Card className="metric-card">
                        <p>อัตราการตอบในรอบล่าสุด</p>
                        <strong>{currentRound?.responseRate === null || !currentRound ? "—" : `${currentRound.responseRate}%`}</strong>
                        <span>
                          {currentRound?.invitedCount
                            ? `${currentRound.responseCount} จาก ${currentRound.invitedCount} คน`
                            : "ไม่มีจำนวนผู้ได้รับเชิญ"}
                        </span>
                      </Card>
                      <Card className="metric-card">
                        <p>คำตอบปลายเปิด</p>
                        <strong>{currentRound?.textAnswerCount ?? 0}</strong>
                        <span>ในรอบล่าสุด</span>
                      </Card>
                    </div>

                    <Card className="action-card">
                      <h3>รอบสำรวจล่าสุด</h3>
                      {currentRound ? (
                        <>
                          <p>{currentRound.surveyTitle} · {formatStatus(currentRound.status)}</p>
                          <div className="live-survey">
                            <div>
                              <span>กลุ่มผู้ตอบ</span>
                              <b>{currentRound.respondentGroup}</b>
                              <strong>{currentRound.responseCount}</strong>
                              <small>คำตอบ</small>
                            </div>
                            <p>ปิดรับ {formatDate(currentRound.closeAt)}</p>
                          </div>
                          <div className="rounds">
                            <h4>รอบสำรวจล่าสุด</h4>
                            {dashboard.recentRounds.map((round) => (
                              <div className="round-item" key={round.id}>
                                <i className={`round-icon ${round.status === "OPEN" ? "green" : "yellow"}`}>
                                  {round.respondentGroup.slice(0, 1)}
                                </i>
                                <div>
                                  <b>{round.surveyTitle}</b>
                                  <span>{round.respondentGroup} · {formatStatus(round.status)}</span>
                                </div>
                                <strong>{round.responseCount}</strong>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <p>ฐานข้อมูลยังไม่มีรอบสำรวจ</p>
                      )}
                    </Card>
                  </div>

                  <div className="bottom-cards">
                    <Card className="bottom-card evaluation">
                      <h3>แบบสำรวจ</h3>
                      <p>จำนวนที่บันทึกไว้ในระบบ</p>
                      <div className="comment-total"><strong>{dashboard.totals.surveys}</strong><span>แบบสำรวจ</span></div>
                      <small>{dashboard.totals.openRounds} รอบกำลังเปิดรับคำตอบ</small>
                    </Card>

                    <Card className="bottom-card issue-card">
                      <h3>ประเด็น</h3>
                      <div className="issue-count">
                        <span className="orange-dot"/>
                        รายการทั้งหมด
                        <b>{dashboard.totals.issues}</b>
                      </div>
                      <div className="issue-line">
                        <span className="mini-dot orange"/>ฉบับร่าง
                        <b>{dashboard.totals.draftIssues}</b>
                      </div>
                      <div className="issue-line">
                        <span className="mini-dot green"/>สถานะอื่น
                        <b>{dashboard.totals.issues - dashboard.totals.draftIssues}</b>
                      </div>
                    </Card>

                    <Card className="bottom-card comment-card">
                      <h3>คำตอบปลายเปิด</h3>
                      <p>จากรอบสำรวจล่าสุด</p>
                      <div className="comment-total">
                        <strong>{currentRound?.textAnswerCount ?? 0}</strong>
                        <span>คำตอบ</span>
                      </div>
                      <small>แสดงเฉพาะคำตอบข้อความที่ไม่ว่าง</small>
                    </Card>

                    <Card className="bottom-card gauge-card">
                      <h3>อัตราการตอบ</h3>
                      <p>รอบสำรวจล่าสุด</p>
                      <div className="comment-total">
                        <strong>{currentRound?.responseRate === null || !currentRound ? "—" : `${currentRound.responseRate}%`}</strong>
                      </div>
                      <small>
                        {currentRound?.invitedCount
                          ? `${currentRound.responseCount} จาก ${currentRound.invitedCount} คน`
                          : "ไม่มีจำนวนผู้ได้รับเชิญ"}
                      </small>
                    </Card>

                    <Card className="bottom-card follow-card">
                      <div className="card-heading"><h3>ประเด็นล่าสุด</h3><span>{dashboard.recentIssues.length} รายการ</span></div>
                      {dashboard.recentIssues.length ? dashboard.recentIssues.slice(0, 3).map((issue) => (
                        <div className="follow-item" key={issue.id}>
                          <b>{issue.code}</b>
                          <div>
                            <strong>{issue.category}</strong>
                            <span>{issue.surveyTitle} · {issue.respondentGroup}</span>
                            <em className={issue.status === "DRAFT" ? "status-wait" : "status-ok"}>
                              {formatStatus(issue.status)}
                            </em>
                          </div>
                        </div>
                      )) : <p>ยังไม่มีประเด็น</p>}
                    </Card>
                  </div>
                </div>

                <aside className="right-column">
                  <Card className="send-card">
                    <h3>รอบสำรวจในระบบ</h3>
                    <p>{dashboard.totals.openRounds} รอบกำลังเปิดรับ</p>
                    {dashboard.recentRounds.length ? dashboard.recentRounds.map((round) => (
                      <div className="round-item" key={round.id}>
                        <i className={`round-icon ${round.status === "OPEN" ? "green" : "yellow"}`}>
                          {round.respondentGroup.slice(0, 1)}
                        </i>
                        <div>
                          <b>{round.surveyTitle}</b>
                          <span>{round.respondentGroup} · {formatStatus(round.status)}</span>
                        </div>
                        <strong>{round.responseCount}/{round.invitedCount ?? "?"}</strong>
                      </div>
                    )) : <p>ยังไม่มีรอบสำรวจ</p>}
                  </Card>

                  <Card className="activity-card">
                    <h3>ประเด็นล่าสุด</h3>
                    {dashboard.recentIssues.length ? dashboard.recentIssues.map((issue) => (
                      <div className="activity" key={issue.id}>
                        <b>{issue.code}</b>
                        <div>
                          <strong>{issue.category}</strong>
                          <span>{issue.detail}</span>
                          <em className={issue.status === "DRAFT" ? "status-wait" : "status-ok"}>
                            {formatStatus(issue.status)}
                          </em>
                        </div>
                      </div>
                    )) : <p>ยังไม่มีประเด็นในฐานข้อมูล</p>}
                  </Card>

                  <Card className="latest-card">
                    <h3>กิจกรรมจากบันทึกระบบ</h3>
                    {dashboard.recentActivity.length ? dashboard.recentActivity.map((entry) => (
                      <div className="latest-item" key={entry.id}>
                        <i>{entry.userName.slice(0, 1)}</i>
                        <div>
                          <strong>{entry.action}</strong>
                          <span>{entry.userName} · {entry.entity}</span>
                          <small>{new Date(entry.createdAt).toLocaleString()}</small>
                        </div>
                      </div>
                    )) : <p>ยังไม่มีบันทึกกิจกรรม</p>}
                  </Card>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
