import { issuesMock } from "@/mocks/issues";
import { reportDataAsOf } from "@/mocks/reports";
import { findRound } from "@/mocks/rounds";
import { findSurvey } from "@/mocks/surveys";
import type { RoundReport } from "@/types/report";
import { formatThaiDateTime } from "./format";
import { allRoundResults } from "./results";
import { answeredCount } from "./score";

// One report per round that has results, in the order of the round list.
// Approved issues (anything past draft) are listed when their evidence comes from a round of the same survey.
export function allRoundReports(): RoundReport[] {
  return allRoundResults().flatMap((results) => {
    const round = findRound(results.roundId);
    const survey = round && findSurvey(round.surveyId);
    if (!round || !survey) return [];

    const issues = issuesMock
      .filter((issue) => issue.status !== "draft" && findRound(issue.evidence.roundId)?.surveyId === round.surveyId)
      .map((issue) => ({ id: issue.id, title: issue.title, recommendation: issue.recommendation }));

    return [
      {
        roundId: round.id,
        roundName: round.name,
        closed: round.status === "closed",
        surveyTitle: survey.title,
        source: `P6 แบบสำรวจรุ่น ${round.surveyVersion}`,
        period: results.period,
        respondents: round.invited
          ? `${round.respondents} คน จากผู้ได้รับเชิญ ${round.invited} คน`
          : `${round.respondents} คน (ไม่ทราบจำนวนผู้ได้รับเชิญ)`,
        respondentCount: round.respondents,
        dataAsOf: reportDataAsOf,
        hidden: results.hidden,
        minimumRespondents: results.minimumRespondents,
        ratings: results.ratings.map((rating) => ({
          id: rating.id,
          text: rating.text,
          answered: answeredCount(rating.counts),
          skipped: rating.skipped,
          average: rating.average,
        })),
        issues,
      },
    ];
  });
}

export function formatAverage(average: number | null): string {
  return average === null ? "–" : average.toFixed(2);
}

// Rows of the XLSX file: the same content as the A4 preview, top to bottom.
export function reportRows(report: RoundReport): { cells: (string | number)[]; bold?: boolean }[] {
  const scores = report.hidden
    ? [
        {
          cells: [
            `ไม่แสดงคะแนนรายข้อ: มีผู้ตอบ ${report.respondentCount} คน น้อยกว่าขั้นต่ำ ${report.minimumRespondents} คน`,
          ],
        },
      ]
    : [
        { cells: ["คำถาม", "ตอบ", "ไม่ตอบ", "เฉลี่ย"], bold: true },
        ...report.ratings.map((rating) => ({
          cells: [
            rating.text,
            rating.answered,
            rating.skipped,
            rating.average === null ? "–" : Number(rating.average.toFixed(2)),
          ],
        })),
      ];

  return [
    { cells: ["รายงานผล", report.surveyTitle], bold: true },
    { cells: ["รอบสำรวจ", report.roundName] },
    { cells: ["ช่วงเวลา", report.period] },
    { cells: ["แหล่งข้อมูล", report.source] },
    { cells: ["ข้อมูล ณ", formatThaiDateTime(report.dataAsOf)] },
    { cells: ["ผู้ตอบ", report.respondents] },
    { cells: [] },
    { cells: ["คะแนนรายข้อ"], bold: true },
    ...scores,
    { cells: [] },
    { cells: ["ประเด็นที่รับรองแล้ว"], bold: true },
    ...(report.issues.length > 0
      ? [
          { cells: ["ประเด็น", "ข้อเสนอแนะ"], bold: true },
          ...report.issues.map((issue) => ({ cells: [issue.title, issue.recommendation] })),
        ]
      : [{ cells: ["ยังไม่มีประเด็นที่รับรองแล้ว"] }]),
  ];
}
