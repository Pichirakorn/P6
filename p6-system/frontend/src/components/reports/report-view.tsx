"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { formatThaiDateTime } from "@/lib/format";
import { formatAverage, reportRows } from "@/lib/report";
import { buildXlsx, xlsxType } from "@/lib/xlsx";
import type { RoundReport } from "@/types/report";

interface ReportViewProps {
  reports: RoundReport[];
  initialRoundId: string;
}

// Reports (Figma 14): pick a round, check the A4 preview, then download it.
// XLSX is built in the browser from the same rows; PDF uses the browser's print dialog
// ("บันทึกเป็น PDF"), which prints only the preview (print styles in reports.css).
export function ReportView({ reports, initialRoundId }: ReportViewProps) {
  const [roundId, setRoundId] = useState(initialRoundId);
  const report = reports.find((item) => item.roundId === roundId) ?? reports[0];

  const selectRound = (id: string) => {
    setRoundId(id);
    window.history.replaceState(null, "", `?round=${encodeURIComponent(id)}`);
  };

  const downloadXlsx = () => {
    const bytes = buildXlsx("รายงาน", reportRows(report), [48, 12, 10, 10]);
    const url = URL.createObjectURL(new Blob([bytes], { type: xlsxType }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `report-${report.roundId}.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section aria-labelledby="reports-heading" className="card panel reports">
      <header className="panel-head">
        <div>
          <h1 id="reports-heading">รายงาน</h1>
          <p>ตรวจตัวอย่างก่อนดาวน์โหลด</p>
        </div>
        <div className="panel-actions">
          <button className="btn btn-text" onClick={downloadXlsx} type="button">
            ดาวน์โหลด XLSX
          </button>
          <button
            aria-describedby="report-pdf-hint"
            className="btn btn-text btn-fill"
            onClick={() => window.print()}
            type="button"
          >
            ดาวน์โหลด PDF
          </button>
          <span className="sr-only" id="report-pdf-hint">
            เปิดหน้าต่างพิมพ์ แล้วเลือกบันทึกเป็น PDF
          </span>
        </div>
      </header>

      <label className="field-label" htmlFor="report-round">
        รอบสำรวจ
      </label>
      <div className="select select-lg report-round">
        <select id="report-round" onChange={(event) => selectRound(event.target.value)} value={report.roundId}>
          {reports.map((item) => (
            <option key={item.roundId} value={item.roundId}>
              {item.roundName}
            </option>
          ))}
        </select>
        <Icon name="chevron" />
      </div>

      <article aria-labelledby="report-title" className="report-sheet">
        <span className="demo-badge">DEMO</span>
        <h2 id="report-title">
          รายงานผล <span>{report.surveyTitle}</span>
        </h2>
        <p className="report-round-name">{report.roundName}</p>

        <table className="table report-info">
          <caption className="sr-only">ข้อมูลรอบสำรวจ</caption>
          <thead>
            <tr>
              <th scope="col">รายการ</th>
              <th scope="col">รายละเอียด</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">ช่วงเวลา</th>
              <td>{report.period}</td>
            </tr>
            <tr>
              <th scope="row">แหล่งข้อมูล</th>
              <td>{report.source}</td>
            </tr>
            <tr>
              <th scope="row">ข้อมูล ณ</th>
              <td>
                <time dateTime={report.dataAsOf}>{formatThaiDateTime(report.dataAsOf)}</time>
              </td>
            </tr>
            <tr>
              <th scope="row">ผู้ตอบ</th>
              <td>{report.respondents}</td>
            </tr>
          </tbody>
        </table>

        <h3>คะแนนรายข้อ</h3>
        {report.hidden ? (
          <p className="report-empty">
            มีผู้ตอบ {report.respondentCount} คน น้อยกว่าขั้นต่ำ {report.minimumRespondents} คน
            จึงไม่แสดงคะแนนรายข้อ เพื่อไม่ให้ระบุตัวผู้ตอบได้
          </p>
        ) : (
          <table className="table report-scores">
            <caption className="sr-only">คะแนนรายข้อ</caption>
            <thead>
              <tr>
                <th scope="col">คำถาม</th>
                <th scope="col">ตอบ</th>
                <th scope="col">ไม่ตอบ</th>
                <th scope="col">เฉลี่ย</th>
              </tr>
            </thead>
            <tbody>
              {report.ratings.map((rating) => (
                <tr key={rating.id}>
                  <td>{rating.text}</td>
                  <td>{rating.answered}</td>
                  <td>{rating.skipped}</td>
                  <td>{formatAverage(rating.average)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h3>ประเด็นที่รับรองแล้ว</h3>
        {report.issues.length > 0 ? (
          <table className="table report-issues">
            <caption className="sr-only">ประเด็นที่รับรองแล้ว</caption>
            <thead>
              <tr>
                <th scope="col">ประเด็น</th>
                <th scope="col">ข้อเสนอแนะ</th>
              </tr>
            </thead>
            <tbody>
              {report.issues.map((issue) => (
                <tr key={issue.id}>
                  <td>{issue.title}</td>
                  <td>{issue.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="report-empty">ยังไม่มีประเด็นที่รับรองแล้ว</p>
        )}
      </article>
    </section>
  );
}
