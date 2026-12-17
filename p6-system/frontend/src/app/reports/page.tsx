import { SectionPage } from "@/components/ui/section-page";

// Route placeholder: report generation and export are not implemented yet.
export default function ReportsPage() {
  return (
    <SectionPage
      title="รายงาน"
      description="สร้างรายงานผลสำรวจและส่งออกข้อมูลที่ผ่านการตรวจสอบ"
      emptyTitle="พื้นที่รายงาน"
      emptyDescription="โมดูลนี้เตรียมไว้สำหรับรายงาน PDF และชุดข้อมูล XLSX"
    />
  );
}
