import type { RatingQuestion, Survey, SurveyVersion } from "@/types/survey";

// Sample data for the survey screens until the API is connected.
// Titles, counts and statuses follow the Figma frames 02–04.

const agreeLevels = ["น้อยที่สุด", "น้อย", "ปานกลาง", "มาก", "มากที่สุด"];

function rating(id: string, text: string, required: boolean): RatingQuestion {
  return { id, type: "rating", text, required, levels: [...agreeLevels] };
}

export const surveysMock: Survey[] = [
  {
    id: "course-satisfaction",
    title: "ความพึงพอใจต่อหลักสูตร",
    description: "ถามความเห็นต่อเนื้อหา การฝึกปฏิบัติ และห้องปฏิบัติการ",
    versions: [
      {
        number: 2,
        status: "locked",
        roundsUsed: 4,
        questions: [
          rating("cs2-q1", "เนื้อหาหลักสูตรตรงกับทักษะที่ใช้ทำงาน", true),
          rating("cs2-q2", "ได้ฝึกเขียนและทดสอบซอฟต์แวร์เพียงพอ", false),
          rating("cs2-q3", "ได้ฝึกทำงานเป็นทีมและสื่อสาร", true),
          rating("cs2-q4", "ห้องปฏิบัติการพร้อมใช้งาน", false),
          {
            id: "cs2-q5",
            type: "choice",
            text: "อยากให้เพิ่มเนื้อหาด้านใดมากที่สุด",
            required: true,
            // Options follow Figma frame 09 (ผลสำรวจ).
            options: ["Cloud และ DevOps", "การทดสอบซอฟต์แวร์", "ข้อมูลและ AI", "UX/UI"],
          },
          { id: "cs2-q6", type: "text", text: "สิ่งที่หลักสูตรควรปรับปรุง", required: false },
        ],
      },
      {
        number: 1,
        status: "confirmed",
        roundsUsed: 0,
        questions: [
          rating("cs1-q1", "เนื้อหาหลักสูตรตรงกับทักษะที่ใช้ทำงาน", true),
          rating("cs1-q2", "ได้ฝึกเขียนและทดสอบซอฟต์แวร์เพียงพอ", false),
          rating("cs1-q3", "ได้ฝึกทำงานเป็นทีมและสื่อสาร", true),
          { id: "cs1-q4", type: "text", text: "สิ่งที่หลักสูตรควรปรับปรุง", required: false },
        ],
      },
    ],
  },
  {
    id: "graduate-skills",
    title: "ทักษะที่ต้องการจากบัณฑิต",
    description: "ถามผู้ใช้บัณฑิตถึงทักษะที่ต้องการในการทำงาน",
    versions: [
      {
        number: 1,
        status: "confirmed",
        roundsUsed: 1,
        questions: [
          rating("gs1-q1", "บัณฑิตสื่อสารและทำงานร่วมกับทีมได้ดี", true),
          rating("gs1-q2", "บัณฑิตเรียนรู้เครื่องมือใหม่ได้เร็ว", true),
          { id: "gs1-q3", type: "text", text: "ทักษะที่อยากให้บัณฑิตมีเพิ่ม", required: false },
        ],
      },
    ],
  },
  {
    id: "lab-readiness",
    title: "ความพร้อมของห้องปฏิบัติการ",
    description: "",
    versions: [
      {
        number: 1,
        status: "draft",
        roundsUsed: 0,
        questions: [
          rating("lr1-q1", "คอมพิวเตอร์ทำงานได้เร็วพอสำหรับงานในวิชา", true),
          rating("lr1-q2", "", true),
        ],
      },
    ],
  },
];

export function findSurvey(id: string): Survey | undefined {
  return surveysMock.find((survey) => survey.id === id);
}

export function findSurveyVersion(surveyId: string, number: number): SurveyVersion | undefined {
  return findSurvey(surveyId)?.versions.find((version) => version.number === number);
}
