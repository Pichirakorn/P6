import { SectionPage } from "@/components/ui/section-page";

// Route placeholder: response data and analysis have not been connected yet.
export default function ResponsesPage() {
  return (
    <SectionPage
      title="คำตอบและผลสำรวจ"
      description="ตรวจสอบคำตอบและผลสรุปแยกตามกลุ่มผู้ตอบและรอบสำรวจ"
      emptyTitle="พื้นที่คำตอบและผลสำรวจ"
      emptyDescription="โมดูลนี้เตรียมไว้สำหรับแสดงคำตอบ จำนวนข้อมูลขาดหาย และผลวิเคราะห์"
    />
  );
}
