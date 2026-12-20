import type { Delivery, Issue, IssueKind, OpenComment } from "@/types/issue";
import { referenceNames } from "./reference";

// Sample comments, issues and send history until the API is connected. Texts follow Figma frames 10–14.
// The dashboard (mocks/overview.ts) counts its tasks, comment categories and tracked issues from these lists.

export const commentsMock: OpenComment[] = [
  // นักศึกษา ปลายภาค 1/2569 (Figma 10): not sorted yet
  {
    id: "c-end-1",
    roundId: "student-2569-1-end",
    text: "แล็บดีขึ้น แต่บางเครื่องยังลงโปรแกรมไม่ครบ",
    category: "uncategorized",
    issueId: null,
  },
  {
    id: "c-end-2",
    roundId: "student-2569-1-end",
    text: "หลายวิชาส่งงานกลุ่มสัปดาห์เดียวกัน อยากให้กระจายกำหนดส่ง",
    category: "uncategorized",
    issueId: null,
  },
  {
    id: "c-end-3",
    roundId: "student-2569-1-end",
    text: "ชอบที่ได้รีวิวโค้ดของเพื่อน อยากให้มีทุกวิชาที่เขียนโปรแกรม",
    category: "uncategorized",
    issueId: null,
  },
  // นักศึกษา ต้นภาค 1/2569: the evidence on Figma 12
  {
    id: "c-start-1",
    roundId: "student-2569-1-start",
    text: "เครื่องในห้องแล็บเปิดโปรแกรมช้า ต้องรอนานก่อนเริ่มทำงาน",
    category: "support",
    issueId: "lab-readiness",
  },
  {
    id: "c-start-2",
    roundId: "student-2569-1-start",
    text: "ปลั๊กไฟในแล็บไม่พอ เวลานำโน้ตบุ๊กมาเองต้องผลัดกันชาร์จ",
    category: "support",
    issueId: "lab-readiness",
  },
  {
    id: "c-alumni-1",
    roundId: "alumni-2569",
    text: "งานแรกต้องเขียนเทสต์เองทั้งหมด ตอนเรียนได้ฝึกกับงานจริงน้อย",
    category: "plo",
    issueId: "testing-practice",
  },
  {
    id: "c-alumni-2",
    roundId: "alumni-2569",
    text: "ไม่คุ้นกับการ deploy บ่อย ๆ ต้องมาเรียน CI/CD ใหม่ตอนเริ่มงาน",
    category: "clo",
    issueId: "continuous-delivery",
  },
  {
    id: "c-grad-1",
    roundId: "graduate-users-2569",
    text: "บัณฑิตเขียนโค้ดได้ดี แต่ควรเขียน unit test ให้เป็นนิสัย",
    category: "plo",
    issueId: null,
  },
];

// Categories offered for each kind of issue.
// Categories come from the IF01 reference data (mocks/reference.ts, Figma 15): an issue for P1 is about
// a support service, a need for P2 is about a learning outcome (PLO or CLO).
export const issueCategories: Record<IssueKind, string[]> = {
  issue: referenceNames("support"),
  need: [...referenceNames("plo"), ...referenceNames("clo")],
};

export const issuesMock: Issue[] = [
  {
    id: "lab-readiness",
    title: "ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ",
    kind: "issue",
    category: "ห้องปฏิบัติการ",
    status: "ci",
    version: 1,
    approvedBy: "ผู้วิเคราะห์หลักสูตร",
    recommendation: "ตรวจเครื่องและโปรแกรมก่อนเปิดภาค และเพิ่มจุดจ่ายไฟ",
    evidence: { roundId: "student-2569-1-start", questionId: "cs2-q4" },
    ci: { code: "CI-2569-014", status: "กำลังดำเนินการ" },
  },
  {
    id: "testing-practice",
    title: "ฝึกทดสอบซอฟต์แวร์กับงานจริงไม่พอ",
    kind: "need",
    category: "PLO2 พัฒนาและทดสอบซอฟต์แวร์",
    status: "approved",
    version: 1,
    approvedBy: "ผู้วิเคราะห์หลักสูตร",
    // Figma 14
    recommendation: "เพิ่มงานทดสอบในโปรเจกต์รายวิชาอย่างน้อยหนึ่งครั้งต่อภาค",
    evidence: { roundId: "alumni-2569", questionId: "cs2-q2" },
    ci: null,
  },
  {
    // Still a draft: no recommendation yet, so it cannot be approved until one is written.
    id: "continuous-delivery",
    title: "ศิษย์เก่าไม่คุ้นกับการส่งมอบงานแบบต่อเนื่อง",
    kind: "need",
    category: "CLO4 ส่งมอบงานแบบต่อเนื่องได้",
    status: "draft",
    version: 1,
    approvedBy: null,
    recommendation: "",
    evidence: { roundId: "alumni-2569", questionId: null },
    ci: null,
  },
];

// Send history, newest first (Figma 13).
export const deliveriesMock: Delivery[] = [
  {
    id: "d-alumni-summary",
    title: "ผลสรุป: ศิษย์เก่า ปี 2569",
    target: "P1",
    sentOn: "2026-10-03",
    result: "failed",
    message: "P1 ไม่ตอบกลับภายในเวลาที่กำหนด",
  },
  {
    id: "d-lab-readiness-1",
    title: "Issue: ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ (รุ่น 1)",
    target: "P1",
    sentOn: "2026-08-26",
    result: "received",
    message: "ได้รับ CI-2569-014",
  },
];

export function findIssue(id: string): Issue | undefined {
  return issuesMock.find((issue) => issue.id === id);
}
