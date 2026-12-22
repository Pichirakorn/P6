import type {
  QuestionType,
  Survey,
  SurveyQuestion,
  SurveySummary,
  VersionStatus,
} from "@/types/survey";

export const statusLabels: Record<VersionStatus, string> = {
  locked: "ใช้งานแล้ว (ล็อก)",
  confirmed: "ยืนยันแล้ว",
  draft: "ร่าง",
};

export const questionTypeLabels: Record<QuestionType, string> = {
  rating: "ให้คะแนน",
  choice: "ตัวเลือก",
  text: "ข้อความ",
};

// Type column of the question table, e.g. "ให้คะแนน 5 ระดับ".
export function describeQuestionType(question: SurveyQuestion): string {
  return question.type === "rating"
    ? `ให้คะแนน ${question.levels.length} ระดับ`
    : questionTypeLabels[question.type];
}

export function summarizeSurvey(survey: Survey): SurveySummary {
  const latest = survey.versions[0];
  return {
    id: survey.id,
    title: survey.title,
    version: latest.number,
    questionCount: latest.questions.length,
    status: latest.status,
    roundsUsed: survey.versions.reduce((total, version) => total + version.roundsUsed, 0),
    // A draft opens straight in the editor; anything else opens the detail page.
    href: latest.status === "draft" ? `/surveys/${survey.id}/edit` : `/surveys/${survey.id}`,
  };
}

// Number of levels offered for a rating question.
export const ratingScales = [3, 4, 5] as const;

const defaultLevels: Record<number, string[]> = {
  3: ["น้อย", "ปานกลาง", "มาก"],
  4: ["น้อยที่สุด", "น้อย", "มาก", "มากที่สุด"],
  5: ["น้อยที่สุด", "น้อย", "ปานกลาง", "มาก", "มากที่สุด"],
};

export function defaultLevelLabels(count: number): string[] {
  return [...(defaultLevels[count] ?? defaultLevels[5])];
}

// Change the number of levels. Untouched default labels are swapped for the new defaults;
// labels the user typed are kept, and new levels start empty.
export function resizeLevels(levels: string[], count: number): string[] {
  const untouched = levels.join("|") === defaultLevelLabels(levels.length).join("|");
  if (untouched) return defaultLevelLabels(count);
  return Array.from({ length: count }, (_, index) => levels[index] ?? "");
}

export function createQuestion(type: QuestionType, id: string): SurveyQuestion {
  switch (type) {
    case "rating":
      return { id, type, text: "", required: true, levels: defaultLevelLabels(5) };
    case "choice":
      return { id, type, text: "", required: true, options: ["", ""] };
    case "text":
      return { id, type, text: "", required: false };
  }
}
