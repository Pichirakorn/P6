import type { ReferenceItem, ReferenceKind } from "@/types/settings";

// Reference data received from another system through IF01 (Figma frame 15). P6 only reads it.
// The issue categories (mocks/issues.ts) come from this list.
const source = "IF01 รุ่นตัวอย่าง 1";

export const referenceMock: ReferenceItem[] = [
  { name: "นักศึกษา", kind: "stakeholder", source },
  { name: "ศิษย์เก่า", kind: "stakeholder", source },
  { name: "ผู้ใช้บัณฑิต", kind: "stakeholder", source },
  { name: "สถานประกอบการ", kind: "stakeholder", source },
  { name: "PLO1 วิเคราะห์และออกแบบซอฟต์แวร์", kind: "plo", source },
  { name: "PLO2 พัฒนาและทดสอบซอฟต์แวร์", kind: "plo", source },
  { name: "PLO3 ทำงานเป็นทีมและสื่อสาร", kind: "plo", source },
  { name: "CLO2 เขียนกรณีทดสอบได้", kind: "clo", source },
  { name: "CLO4 ส่งมอบงานแบบต่อเนื่องได้", kind: "clo", source },
  { name: "ห้องปฏิบัติการ", kind: "support", source },
  { name: "อาจารย์ที่ปรึกษา", kind: "support", source },
];

export function referenceNames(kind: ReferenceKind): string[] {
  return referenceMock.filter((item) => item.kind === kind).map((item) => item.name);
}
