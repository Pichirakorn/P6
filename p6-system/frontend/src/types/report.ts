// Report of one round (Figma frame 14): what the A4 preview, the PDF and the XLSX file show.
// Only group results: no single person's answers.
export interface RoundReport {
  roundId: string;
  roundName: string;
  closed: boolean;
  surveyTitle: string;
  // "P6 แบบสำรวจรุ่น 2"
  source: string;
  period: string;
  // "14 คน จากผู้ได้รับเชิญ 18 คน"
  respondents: string;
  respondentCount: number;
  dataAsOf: string; // ISO date-time
  // Below the minimum group size the scores stay hidden, as on the results page.
  hidden: boolean;
  minimumRespondents: number;
  ratings: { id: string; text: string; answered: number; skipped: number; average: number | null }[];
  issues: { id: string; title: string; recommendation: string }[];
}
