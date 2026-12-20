import type { ReferenceKind } from "@/types/settings";

// Column "ชนิด" of the reference data (Figma 15).
export const referenceKindLabels: Record<ReferenceKind, string> = {
  stakeholder: "กลุ่มผู้มีส่วนได้ส่วนเสีย",
  plo: "PLO (ผลลัพธ์ระดับหลักสูตร)",
  clo: "CLO (ผลลัพธ์ระดับรายวิชา)",
  support: "บริการสนับสนุน",
};
