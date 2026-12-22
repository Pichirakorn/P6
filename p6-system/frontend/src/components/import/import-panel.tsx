"use client";

import { useEffect, useRef, useState } from "react";
import { checkImport, type ImportCheck, type ImportColumn, type ImportFile } from "@/lib/csv-import";
import { describeQuestionType } from "@/lib/survey";
import type { AnswerMode } from "@/types/round";
import type { SurveyQuestion } from "@/types/survey";

interface ImportPanelProps {
  roundName: string;
  respondents: number;
  mode: AnswerMode;
  questions: SurveyQuestion[];
  files: ImportFile[];
}

const columnUse = (column: ImportColumn) => {
  if (column.kind === "respondent") return "รหัสผู้ตอบ";
  if (column.kind === "question") return `ข้อ ${column.number} · ${describeQuestionType(column.question)}`;
  return "ไม่ใช้";
};

// Import answers into a closed round (Figma 08). Picking a sample file checks it against the round's
// survey version right away. Importing only shows a confirmation; nothing is saved yet.
export function ImportPanel({ roundName, respondents, mode, questions, files }: ImportPanelProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [imported, setImported] = useState<number | null>(null);
  const pendingFocus = useRef<string | null>(null);

  // The pressed button disappears after import, cancel and "นำเข้าไฟล์อื่น", so focus moves to what replaces it.
  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const fileIndex = files.findIndex((file) => file.name === selected);
  const file = files[fileIndex];
  const check = file ? checkImport(file.content, questions, mode) : null;

  let status = "";
  if (imported === null && file && check) {
    status = check.issues.length
      ? `ตรวจ ${file.name} แล้ว พบข้อผิดพลาด ${check.issues.length} จุด`
      : `ตรวจ ${file.name} แล้ว พร้อมนำเข้า ${check.rows} คำตอบ`;
  }

  const confirmImport = () => {
    if (!check) return;
    pendingFocus.current = "import-done";
    setImported(check.rows);
  };

  const cancel = () => {
    pendingFocus.current = `import-file-${fileIndex}`;
    setSelected(null);
  };

  const startOver = () => {
    pendingFocus.current = "import-file-0";
    setSelected(null);
    setImported(null);
  };

  return (
    <section aria-labelledby="import-heading" className="card panel import">
      <header className="panel-head">
        <div>
          <h1 id="import-heading">นำเข้าข้อมูล</h1>
          <p>นำคำตอบจากไฟล์ CSV หรือ XLSX เข้ารอบสำรวจที่ปิดแล้ว</p>
        </div>
      </header>

      <p className="sr-only" role="status">
        {status}
      </p>

      {imported !== null ? (
        <div className="notice">
          <h2 id="import-done" tabIndex={-1}>
            นำเข้า {imported} คำตอบเข้ารอบ “{roundName}” แล้ว
          </h2>
          <p>
            รอบนี้จะมีคำตอบรวม {respondents + imported} คำตอบ ต้นแบบนี้ยังไม่บันทึกคำตอบจริง
            หน้าผลสำรวจจึงยังแสดง {respondents} คำตอบเท่าเดิม
          </p>
          <div className="form-actions">
            <button className="btn btn-text" onClick={startOver} type="button">
              นำเข้าไฟล์อื่น
            </button>
          </div>
        </div>
      ) : (
        <>
          <h2 className="section-title">เลือกไฟล์</h2>
          <p className="import-intro">
            นำเข้าสู่รอบ <strong>{roundName}</strong> ซึ่งมี {respondents} คำตอบ ต้นแบบนี้ใช้ไฟล์ตัวอย่างแทนการอัปโหลด
          </p>
          <div aria-label="ไฟล์ตัวอย่าง" className="chips import-files" role="group">
            {files.map((item, index) => (
              <button
                aria-pressed={item.name === selected}
                className="chip"
                id={`import-file-${index}`}
                key={item.name}
                onClick={() => setSelected(item.name)}
                type="button"
              >
                {item.label}: {item.name}
              </button>
            ))}
          </div>
          {file && check && <CheckResult check={check} fileName={file.name} onCancel={cancel} onImport={confirmImport} />}
        </>
      )}
    </section>
  );
}

interface CheckResultProps {
  fileName: string;
  check: ImportCheck;
  onImport: () => void;
  onCancel: () => void;
}

function CheckResult({ fileName, check, onImport, onCancel }: CheckResultProps) {
  const errors = check.issues.length;

  return (
    <section aria-labelledby="import-check-heading" className="import-check">
      <h2 className="section-title" id="import-check-heading">
        ตรวจไฟล์ {fileName}
      </h2>

      {errors > 0 ? (
        <>
          <div className="form-alert">
            <strong>พบข้อผิดพลาด {errors} จุด จึงยังนำเข้าไม่ได้</strong>
            <p>แก้ไฟล์ตามรายการนี้แล้วเลือกไฟล์อีกครั้ง ยังไม่มีคำตอบใดถูกนำเข้า</p>
          </div>
          <div className="table-scroll">
            <table className="table issue-table">
              <thead>
                <tr>
                  <th scope="col">แถว</th>
                  <th scope="col">คอลัมน์</th>
                  <th scope="col">ปัญหา</th>
                </tr>
              </thead>
              <tbody>
                {check.issues.map((issue) => (
                  <tr key={`${issue.row}-${issue.column}-${issue.message}`}>
                    <td>{issue.row === 1 ? "1 (หัวตาราง)" : issue.row}</td>
                    <td>{issue.column}</td>
                    <td>{issue.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <p className="import-summary">
            {check.rows} แถว {check.columns.length} คอลัมน์ ไม่พบข้อผิดพลาด
          </p>
          <div className="table-scroll">
            <table className="table mapping-table">
              <thead>
                <tr>
                  <th scope="col">คอลัมน์ในไฟล์</th>
                  <th scope="col">ใช้เป็น</th>
                </tr>
              </thead>
              <tbody>
                {check.columns.map((column) => (
                  <tr key={column.header}>
                    <th scope="row">{column.header}</th>
                    <td>{columnUse(column)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="form-actions">
            <button className="btn btn-text btn-fill" onClick={onImport} type="button">
              นำเข้า {check.rows} คำตอบ
            </button>
            <button className="btn btn-text btn-quiet" onClick={onCancel} type="button">
              ยกเลิก
            </button>
          </div>
        </>
      )}
    </section>
  );
}
