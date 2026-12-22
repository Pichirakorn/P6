import type { Round } from "@/types/round";
import { overviewMock } from "./overview";

// Sample rounds until the API is connected. Names, dates and counts follow Figma frame 05;
// ids and counts match the dashboard sample (mocks/overview.ts).

export const defaultInstructions =
  "แบบสำรวจนี้ใช้เพื่อปรับปรุงหลักสูตรวิศวกรรมซอฟต์แวร์ ผลจะแสดงเป็นภาพรวมของกลุ่มเท่านั้น คุณหยุดตอบได้ทุกเมื่อก่อนกดส่ง";

export const respondentGroupNames = overviewMock.respondentGroups.map((group) => group.name);

// Sample respondent links. They do not open anywhere yet.
const link = (code: string) => `https://p6.example/s/${code}`;

export const roundsMock: Round[] = [
  {
    id: "student-2569-1-end",
    name: "นักศึกษา ปลายภาค 1/2569",
    group: "นักศึกษา",
    surveyId: "course-satisfaction",
    surveyVersion: 2,
    opensOn: "2026-12-03",
    closesOn: "2026-12-20",
    invited: 20,
    respondents: 12,
    status: "open",
    mode: "anonymous",
    instructions: defaultInstructions,
    link: link("r3"),
  },
  {
    id: "student-2569-1-start",
    name: "นักศึกษา ต้นภาค 1/2569",
    group: "นักศึกษา",
    surveyId: "course-satisfaction",
    surveyVersion: 2,
    opensOn: "2026-08-05",
    closesOn: "2026-08-19",
    invited: 18,
    respondents: 14,
    status: "closed",
    mode: "anonymous",
    instructions: defaultInstructions,
    link: link("r1"),
  },
  {
    id: "alumni-2569",
    name: "ศิษย์เก่า ปี 2569",
    group: "ศิษย์เก่า",
    surveyId: "course-satisfaction",
    surveyVersion: 2,
    opensOn: "2026-09-03",
    closesOn: "2026-09-22",
    invited: null,
    respondents: 11,
    status: "closed",
    mode: "anonymous",
    instructions: defaultInstructions,
    link: link("r2"),
  },
  {
    id: "graduate-users-2569",
    name: "ผู้ใช้บัณฑิต ปี 2569",
    group: "ผู้ใช้บัณฑิต",
    surveyId: "course-satisfaction",
    surveyVersion: 2,
    opensOn: "2026-10-07",
    closesOn: "2026-11-01",
    invited: 9,
    respondents: 3,
    status: "closed",
    mode: "identified",
    instructions: defaultInstructions,
    link: link("r4"),
  },
  {
    // Still a draft, so its survey version stays "ยืนยันแล้ว" (not locked) on the survey pages.
    id: "employers-2569",
    name: "สถานประกอบการ ปี 2569",
    group: "สถานประกอบการ",
    surveyId: "graduate-skills",
    surveyVersion: 1,
    opensOn: "2026-12-24",
    closesOn: "2027-01-21",
    invited: null,
    respondents: 0,
    status: "draft",
    mode: "identified",
    instructions: defaultInstructions,
    link: link("r5"),
  },
];

export function findRound(id: string): Round | undefined {
  return roundsMock.find((round) => round.id === id);
}
