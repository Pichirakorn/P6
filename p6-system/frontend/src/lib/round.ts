import type { StatusFill } from "@/components/ui/status";
import { surveysMock } from "@/mocks/surveys";
import type { AnswerMode, Round, RoundStatus, RoundSummary, SurveyVersionOption } from "@/types/round";
import type { Survey } from "@/types/survey";
import { formatThaiDate } from "./format";

export const roundStatusLabels: Record<RoundStatus, string> = {
  draft: "ร่าง",
  open: "เปิดรับคำตอบ",
  closed: "ปิดแล้ว",
};

// Draft = empty dot, open = half (in progress), closed = full.
export const roundStatusFills: Record<RoundStatus, StatusFill> = {
  draft: "empty",
  open: "half",
  closed: "full",
};

export const answerModeLabels: Record<AnswerMode, string> = {
  anonymous: "นิรนาม",
  identified: "ระบุตัวตน",
};

export const answerModeDescriptions: Record<AnswerMode, string> = {
  anonymous: "นิรนาม: ไม่เก็บข้อมูลที่ระบุตัวผู้ตอบ",
  identified: "ระบุตัวตน: เก็บรหัสผู้ตอบ และแสดงตามสิทธิ์เท่านั้น",
};

// "3 ธ.ค. 2569 ถึง 20 ธ.ค. 2569"
export function formatPeriod(round: Pick<Round, "opensOn" | "closesOn">): string {
  return `${formatThaiDate(round.opensOn)} ถึง ${formatThaiDate(round.closesOn)}`;
}

// "12 จาก 20 คน", or "11 คน" when the number invited is unknown.
export function formatResponses(round: Pick<Round, "respondents" | "invited">): string {
  return round.invited ? `${round.respondents} จาก ${round.invited} คน` : `${round.respondents} คน`;
}

// Code at the end of the respondent link: "https://p6.example/s/r3" -> "r3".
export function respondentCode(round: Pick<Round, "link">): string {
  return new URL(round.link).pathname.split("/").filter(Boolean).pop() ?? "";
}

// Where this app shows the respondent page for a round (Figma 17): "/s/r3".
export function respondentPath(round: Pick<Round, "link">): string {
  return `/s/${respondentCode(round)}`;
}

export function summarizeRound(round: Round): RoundSummary {
  return {
    id: round.id,
    name: round.name,
    group: round.group,
    period: formatPeriod(round),
    responses: formatResponses(round),
    status: round.status,
  };
}

// Survey versions a new round can use: only versions that are no longer drafts.
export function surveyVersionOptions(surveys: Survey[]): SurveyVersionOption[] {
  return surveys.flatMap((survey) =>
    survey.versions
      .filter((version) => version.status !== "draft")
      .map((version) => ({
        value: `${survey.id}:${version.number}`,
        surveyId: survey.id,
        label: `${survey.title} รุ่น ${version.number}`,
      })),
  );
}

export function surveyVersionLabel(
  round: Pick<Round, "surveyId" | "surveyTitle" | "surveyVersion">,
): string {
  if (round.surveyTitle) return `${round.surveyTitle} รุ่น ${round.surveyVersion}`;
  const survey = surveysMock.find((item) => item.id === round.surveyId);
  return survey ? `${survey.title} รุ่น ${round.surveyVersion}` : `รุ่น ${round.surveyVersion}`;
}
