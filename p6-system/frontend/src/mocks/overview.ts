import { issueProgress, issueStatusLabels, issueTargets } from "@/lib/issue";
import { ratingAverage } from "@/lib/score";
import type { CommentCategory } from "@/types/issue";
import type { OverviewData, PendingTask, QuestionScore, Tone } from "@/types/overview";
import { commentsMock, deliveriesMock, issuesMock } from "./issues";
import { roundAnswersMock } from "./responses";
import { findSurveyVersion, surveysMock } from "./surveys";

// Rating questions of the survey version both sample rounds use (ความพึงพอใจต่อหลักสูตร รุ่น 2).
const ratingQuestions = (findSurveyVersion("course-satisfaction", 2)?.questions ?? []).filter(
  (question) => question.type === "rating",
);

// Averages come from the answer counts in mocks/responses.ts, so the dashboard and the results page agree.
function questionScores(roundId: string): QuestionScore[] {
  const { counts } = roundAnswersMock[roundId];
  return ratingQuestions.map((question, index) => ({
    no: index + 1,
    text: question.text,
    average: ratingAverage(counts[question.id] ?? []) ?? 0,
  }));
}

// Counts below come from the other sample lists, so the dashboard matches the pages it links to.
const commentsIn = (roundId: string) => commentsMock.filter((comment) => comment.roundId === roundId);
const uncategorized = (roundId?: string) =>
  commentsMock.filter((comment) => comment.category === "uncategorized" && (!roundId || comment.roundId === roundId))
    .length;
const issuesWith = (status: string) => issuesMock.filter((issue) => issue.status === status).length;
const categoryTones: { category: CommentCategory; name: string; tone: Tone }[] = [
  { category: "plo", name: "PLO", tone: 5 },
  { category: "clo", name: "CLO", tone: 4 },
  { category: "support", name: "บริการสนับสนุน", tone: 3 },
  { category: "uncategorized", name: "ยังไม่จัดหมวด", tone: 2 },
];

// Sample data matching the Figma design "01 ภาพรวม".
// It lets the frontend run without the backend; replace it with an API call when one is ready.
export const overviewMock: OverviewData = {
  rounds: [
    {
      id: "student-2569-1-end",
      group: "นักศึกษา",
      label: "นักศึกษา ปลายภาค 1/2569",
      isOpen: true,
      invited: 20,
      respondents: 12,
      closesOn: "2026-12-20",
      questions: questionScores("student-2569-1-end"),
      openComments: commentsIn("student-2569-1-end").length,
      uncategorizedComments: uncategorized("student-2569-1-end"),
    },
    {
      id: "student-2569-1-start",
      group: "นักศึกษา",
      label: "นักศึกษา ต้นภาค 1/2569",
      isOpen: false,
      invited: 18,
      respondents: 14,
      closesOn: "2026-08-19",
      // Figma showed 3.77 and 4.05 for ข้อ 1 and 3. With 14 respondents and both questions required,
      // no answer counts give those, so the nearest ones (3.79, 4.07) are used.
      questions: questionScores("student-2569-1-start"),
      openComments: commentsIn("student-2569-1-start").length,
      uncategorizedComments: uncategorized("student-2569-1-start"),
    },
  ],
  defaultCompareRoundId: "student-2569-1-start",
  respondentGroups: [
    { name: "นักศึกษา", initial: "น", tone: 5, respondents: 12 },
    { name: "ศิษย์เก่า", initial: "ศ", tone: 3, respondents: 11 },
    { name: "ผู้ใช้บัณฑิต", initial: "ผ", tone: 2, respondents: 3 },
    { name: "สถานประกอบการ", initial: "ส", tone: 4, respondents: null },
  ],
  minimumGroupSize: 5,
  pilotMinimumResponses: 10,
  // Same sample link as the round page (mocks/rounds.ts).
  respondentLink: "https://p6.example/s/r3",
  pendingTasks: [
    { id: "uncategorizedComments", label: "ความเห็นยังไม่จัดหมวด", count: uncategorized(), tone: 2, href: "/responses/comments" },
    { id: "awaitingApproval", label: "ประเด็นรอรับรอง", count: issuesWith("draft"), tone: 3, href: "/issues" },
    { id: "readyToSend", label: "ประเด็นพร้อมส่ง P1/P2", count: issuesWith("approved"), tone: 5, href: "/issues/send" },
    {
      id: "failedSends",
      label: "รายการที่ส่งไม่สำเร็จ",
      count: deliveriesMock.filter((delivery) => delivery.result === "failed").length,
      tone: 1,
      href: "/issues/send",
    },
    {
      id: "draftSurveys",
      label: "แบบสำรวจที่ยังเป็นร่าง",
      count: surveysMock.filter((survey) => survey.versions[0]?.status === "draft").length,
      tone: 4,
      href: "/surveys",
    },
  ],
  commentCategories: categoryTones.map(({ category, name, tone }) => ({
    name,
    count: commentsMock.filter((comment) => comment.category === category).length,
    tone,
  })),
  trackedIssues: issuesMock.map((issue) => ({
    system: issueTargets[issue.kind],
    title: issue.title,
    status: issueStatusLabels[issue.status],
    ciCode: issue.ci?.code,
    progress: issueProgress[issue.status],
  })),
  deliveries: deliveriesMock.map((delivery) => ({
    system: delivery.target,
    title: delivery.title,
    sentOn: delivery.sentOn,
    succeeded: delivery.result === "received",
  })),
  activities: [
    { action: "เปิดรอบ นักศึกษา ปลายภาค 1/2569", actor: "ผู้ดูแลแบบสำรวจ", on: "2026-12-03" },
    {
      action: "ส่งประเด็น ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ ไป P1",
      actor: "ผู้วิเคราะห์หลักสูตร",
      on: "2026-08-26",
    },
    {
      action: "รับรองประเด็น ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ",
      actor: "ผู้วิเคราะห์หลักสูตร",
      on: "2026-08-25",
    },
  ],
};

// Counts shown as badges in the sidebar and top bar.
const taskCount = (id: PendingTask["id"]) =>
  overviewMock.pendingTasks.find((task) => task.id === id)?.count ?? 0;

export const navCounts = {
  uncategorizedComments: taskCount("uncategorizedComments"),
  readyToSend: taskCount("readyToSend"),
  pendingTasks: overviewMock.pendingTasks.reduce((sum, task) => sum + (task.count ?? 0), 0),
};
