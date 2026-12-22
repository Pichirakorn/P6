import type { ImportFile } from "@/lib/csv-import";

// Sample files for the import page (Figma 08), which uses them instead of an upload.
// Both are for "ผู้ใช้บัณฑิต ปี 2569" (ความพึงพอใจต่อหลักสูตร รุ่น 2, identified).

export const importTargetRoundId = "graduate-users-2569";

const header =
  "รหัสผู้ตอบ,เนื้อหาหลักสูตรตรงกับทักษะที่ใช้ทำงาน,ได้ฝึกเขียนและทดสอบซอฟต์แวร์เพียงพอ,ได้ฝึกทำงานเป็นทีมและสื่อสาร,ห้องปฏิบัติการพร้อมใช้งาน,อยากให้เพิ่มเนื้อหาด้านใดมากที่สุด,สิ่งที่หลักสูตรควรปรับปรุง";

export const importSamplesMock: ImportFile[] = [
  {
    name: "grad-employers-oct.csv",
    label: "ไฟล์ถูกต้อง",
    content: [
      header,
      'E-031,4,3,4,3,Cloud และ DevOps,"อยากให้ฝึกใช้ CI/CD กับโครงงานจริง"',
      "E-032,5,4,4,,การทดสอบซอฟต์แวร์,",
      'E-033,3,3,5,2,ข้อมูลและ AI,"ห้องปฏิบัติการควรเปิดนานขึ้น, โดยเฉพาะช่วงสอบ"',
      "E-034,4,,4,3,Cloud และ DevOps,",
    ].join("\n"),
  },
  {
    // Made from รุ่น 1 headers: the lab question has its old wording and the choice question is missing.
    // Rows 3 and 4 also have a score out of range, an empty required answer, a repeated id and text as a score.
    name: "grad-employers-old.csv",
    label: "ไฟล์มีข้อผิดพลาด",
    content: [
      "รหัสผู้ตอบ,เนื้อหาหลักสูตรตรงกับทักษะที่ใช้ทำงาน,ได้ฝึกเขียนและทดสอบซอฟต์แวร์เพียงพอ,ได้ฝึกทำงานเป็นทีมและสื่อสาร,ความพร้อมของห้องปฏิบัติการ,สิ่งที่หลักสูตรควรปรับปรุง",
      "E-021,4,3,4,3,",
      'E-022,6,4,,2,"ขอวิชาเลือกด้าน Cloud"',
      "E-022,3,ดี,4,3,",
    ].join("\n"),
  },
];
