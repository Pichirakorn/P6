import type { AnswerMode } from "@/types/round";
import type { SurveyQuestion } from "@/types/survey";

// Checks a CSV of answers before it is imported into a round (Figma 08).
// The file has one header row, then one row per respondent. Each header is a question's text;
// "รหัสผู้ตอบ" holds the respondent id and must be there only when the round is identified.

export const respondentIdHeader = "รหัสผู้ตอบ";

// A file to check; label says what kind of sample it is ("ไฟล์ถูกต้อง").
export interface ImportFile {
  name: string;
  label: string;
  content: string;
}

export type ImportColumn =
  | { header: string; kind: "respondent" }
  | { header: string; kind: "question"; number: number; question: SurveyQuestion }
  | { header: string; kind: "unknown" };

// row counts like a spreadsheet: 1 is the header row.
export interface ImportIssue {
  row: number;
  column: string;
  message: string;
}

export interface ImportCheck {
  rows: number;
  columns: ImportColumn[];
  issues: ImportIssue[];
}

// Reads a quoted part from just after its opening quote; end is the closing quote, or the end of the text.
function readQuoted(text: string, start: number): { value: string; end: number } {
  let value = "";
  let index = start;
  while (index < text.length) {
    if (text[index] !== '"') {
      value += text[index];
      index += 1;
    } else if (text[index + 1] === '"') {
      value += '"';
      index += 2;
    } else break;
  }
  return { value, end: index };
}

// Commas between fields; a field in double quotes may hold commas, line breaks and "" for a quote.
export function parseCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      const quoted = readQuoted(text, index + 1);
      field += quoted.value;
      index = quoted.end;
    } else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records;
}

function checkAnswer(question: SurveyQuestion, value: string): string | null {
  if (value === "") return question.required ? "ข้อนี้ต้องตอบ แต่ช่องนี้ว่าง" : null;
  if (question.type === "rating") {
    const score = Number(value);
    const levels = question.levels.length;
    if (!Number.isInteger(score) || score < 1 || score > levels) return `“${value}” ไม่ใช่คะแนน 1–${levels}`;
  }
  if (question.type === "choice" && !question.options.includes(value)) {
    return `“${value}” ไม่ตรงกับตัวเลือกของข้อนี้`;
  }
  return null;
}

function toColumn(header: string, questions: SurveyQuestion[]): ImportColumn {
  if (header === respondentIdHeader) return { header, kind: "respondent" };
  const index = questions.findIndex((question) => question.text.trim() === header);
  return index === -1
    ? { header, kind: "unknown" }
    : { header, kind: "question", number: index + 1, question: questions[index] };
}

// Columns in the file that should not be there.
function checkColumns(columns: ImportColumn[], mode: AnswerMode): ImportIssue[] {
  const issues: ImportIssue[] = [];
  for (const column of columns) {
    if (column.kind === "unknown") {
      issues.push({ row: 1, column: column.header || "(หัวคอลัมน์ว่าง)", message: "ไม่พบคำถามนี้ในแบบสำรวจรุ่นที่รอบนี้ใช้" });
    }
    if (column.kind === "respondent" && mode === "anonymous") {
      issues.push({ row: 1, column: column.header, message: "รอบนี้ตอบแบบนิรนาม ไฟล์ต้องไม่มีรหัสผู้ตอบ" });
    }
  }
  return issues;
}

// Columns that should be in the file but are not.
function checkMissingColumns(headers: string[], questions: SurveyQuestion[], mode: AnswerMode): ImportIssue[] {
  const issues: ImportIssue[] = [];
  if (mode === "identified" && !headers.includes(respondentIdHeader)) {
    issues.push({ row: 1, column: respondentIdHeader, message: "รอบนี้ระบุตัวตน ไฟล์ต้องมีคอลัมน์รหัสผู้ตอบ" });
  }
  for (const question of questions) {
    if (question.required && !headers.includes(question.text.trim())) {
      issues.push({ row: 1, column: question.text, message: "ไม่มีคอลัมน์ของข้อที่ต้องตอบ" });
    }
  }
  return issues;
}

// idRows maps each respondent id to the first row that used it; a new id is added here.
function checkRespondentId(value: string, row: number, idRows: Map<string, number>): string | null {
  if (value === "") return "ไม่มีรหัสผู้ตอบ";
  const firstRow = idRows.get(value);
  if (firstRow) return `“${value}” ซ้ำกับแถว ${firstRow}`;
  idRows.set(value, row);
  return null;
}

function checkCell(column: ImportColumn, value: string, row: number, idRows: Map<string, number>): string | null {
  if (column.kind === "respondent") return checkRespondentId(value, row, idRows);
  if (column.kind === "question") return checkAnswer(column.question, value);
  return null;
}

function checkRecord(record: string[], row: number, columns: ImportColumn[], idRows: Map<string, number>): ImportIssue[] {
  if (record.length !== columns.length) {
    return [{ row, column: "ทั้งแถว", message: `มี ${record.length} ช่อง แต่หัวตารางมี ${columns.length} คอลัมน์` }];
  }
  const issues: ImportIssue[] = [];
  record.forEach((cell, col) => {
    const column = columns[col];
    const message = checkCell(column, cell.trim(), row, idRows);
    if (message) issues.push({ row, column: column.header, message });
  });
  return issues;
}

export function checkImport(text: string, questions: SurveyQuestion[], mode: AnswerMode): ImportCheck {
  // Excel saves UTF-8 CSV with a byte order mark.
  const [headerRow = [], ...records] = parseCsv(text.replace(/^\uFEFF/, ""));
  const headers = headerRow.map((header) => header.trim());
  const columns = headers.map((header) => toColumn(header, questions));
  const issues = [...checkColumns(columns, mode), ...checkMissingColumns(headers, questions, mode)];

  const idRows = new Map<string, number>();
  let rows = 0;

  records.forEach((record, index) => {
    if (record.every((cell) => cell.trim() === "")) return;
    rows += 1;
    for (const issue of checkRecord(record, index + 2, columns, idRows)) issues.push(issue);
  });

  if (rows === 0) issues.push({ row: 2, column: "ทั้งไฟล์", message: "ไม่มีคำตอบในไฟล์" });

  return { rows, columns, issues };
}
