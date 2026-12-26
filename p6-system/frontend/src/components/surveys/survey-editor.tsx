"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { createQuestion, questionTypeLabels, ratingScales, resizeLevels } from "@/lib/survey";
import type { QuestionType, SurveyDraft, SurveyQuestion } from "@/types/survey";
import { BackLink } from "@/components/ui/panel";
import { api } from "@/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { ApiSurvey } from "@/types/api";
import { SurveyPreview } from "./survey-preview";

interface SurveyEditorProps {
  initial: SurveyDraft;
  versionNumber: number;
  surveyId?: string;
  // Set when this draft starts as a copy of an earlier, confirmed version.
  copiedFrom?: number;
}

const addTypes: QuestionType[] = ["rating", "choice", "text"];
const titleInputId = "survey-title-input";
const alertId = "editor-alert";

interface Problem {
  message: string;
  focusId: string;
}

// What still blocks "ยืนยันรุ่น". invalid lists every field id to mark in red.
function findProblems(title: string, questions: SurveyQuestion[]) {
  const problems: Problem[] = [];
  const invalid = new Set<string>();

  if (!title.trim()) {
    problems.push({ message: "ใส่ชื่อแบบสำรวจ", focusId: titleInputId });
    invalid.add(titleInputId);
  }
  if (questions.length === 0) {
    problems.push({ message: "เพิ่มคำถามอย่างน้อย 1 ข้อ", focusId: "add-rating" });
  }

  questions.forEach((question, index) => {
    const no = `ข้อ ${index + 1}`;
    if (!question.text.trim()) {
      problems.push({ message: `${no}: ใส่คำถาม`, focusId: `${question.id}-text` });
      invalid.add(`${question.id}-text`);
    }
    if (question.type === "rating") {
      const empty = question.levels.flatMap((label, i) => (label.trim() ? [] : [`${question.id}-level-${i}`]));
      if (empty.length > 0) {
        problems.push({ message: `${no}: ใส่คำอธิบายให้ครบทุกระดับ`, focusId: empty[0] });
        empty.forEach((id) => invalid.add(id));
      }
    }
    if (question.type === "choice") {
      const filled = question.options.filter((option) => option.trim()).length;
      if (filled < 2) {
        const empty = question.options.flatMap((option, i) => (option.trim() ? [] : [`${question.id}-option-${i}`]));
        problems.push({ message: `${no}: ใส่ตัวเลือกอย่างน้อย 2 ตัวเลือก`, focusId: empty[0] ?? `${question.id}-add-option` });
        empty.forEach((id) => invalid.add(id));
      }
    }
  });

  return { problems, invalid };
}

// Create or edit one survey version (Figma 04). Nothing is sent to the server yet:
// the data lives in this page until it is reloaded.
export function SurveyEditor({ initial, versionNumber, surveyId, copiedFrom }: SurveyEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [questions, setQuestions] = useState(initial.questions);
  const [showErrors, setShowErrors] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [currentSurveyId, setCurrentSurveyId] = useState(surveyId);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const idCount = useRef(0);
  const pendingFocus = useRef<string | null>(null);

  // Move focus after React has rendered the change (new question, moved card, ...).
  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const focusLater = (id: string) => {
    pendingFocus.current = id;
  };

  const newId = () => {
    idCount.current += 1;
    return `added-${idCount.current}`;
  };

  const { problems, invalid } = findProblems(title, questions);
  const isInvalid = (id: string) => (showErrors && invalid.has(id) ? true : undefined);

  const updateQuestion = (next: SurveyQuestion) =>
    setQuestions((list) => list.map((question) => (question.id === next.id ? next : question)));

  const addQuestion = (type: QuestionType) => {
    const question = createQuestion(type, newId());
    setQuestions((list) => [...list, question]);
    focusLater(`${question.id}-text`);
  };

  const moveQuestion = (index: number, step: -1 | 1) => {
    const target = index + step;
    const moved = questions[index];
    setQuestions((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
    // Keep focus on the same button; at the first or last place it becomes disabled,
    // so fall back to the opposite one.
    const atEdge = target === 0 || target === questions.length - 1;
    focusLater(`${moved.id}-${atEdge ? (step < 0 ? "down" : "up") : step < 0 ? "up" : "down"}`);
  };

  const duplicateQuestion = (index: number) => {
    const source = questions[index];
    const copy: SurveyQuestion =
      source.type === "rating"
        ? { ...source, id: newId(), levels: [...source.levels] }
        : source.type === "choice"
          ? { ...source, id: newId(), options: [...source.options] }
          : { ...source, id: newId() };
    setQuestions((list) => [...list.slice(0, index + 1), copy, ...list.slice(index + 1)]);
    focusLater(`${copy.id}-text`);
  };

  const removeQuestion = (index: number) => {
    const neighbour = questions[index + 1] ?? questions[index - 1];
    setQuestions((list) => list.filter((_, i) => i !== index));
    focusLater(neighbour ? `${neighbour.id}-text` : "add-rating");
  };

  const confirmVersion = async () => {
    if (problems.length > 0) {
      if (showErrors) document.getElementById(alertId)?.focus();
      else {
        setShowErrors(true);
        focusLater(alertId);
      }
      return;
    }
    if (!window.confirm(`ยืนยันรุ่น ${versionNumber}? หลังยืนยันแล้วจะแก้คำถามในรุ่นนี้ไม่ได้`)) return;
    setSaving(true);
    setSaveError(null);
    try {
      const payload = { title, description, questions };
      const { data: saved } = currentSurveyId
        ? await api.put<ApiSurvey>(`/surveys/${currentSurveyId}`, payload)
        : await api.post<ApiSurvey>("/surveys", payload);
      setCurrentSurveyId(saved.id);
      await api.post(`/surveys/${saved.id}/confirm`);
      setConfirmed(true);
      setShowErrors(false);
      router.push(`/surveys/${saved.id}`);
    } catch (error) {
      setSaveError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const statusLine = confirmed
    ? `รุ่น ${versionNumber} ยืนยันแล้ว แก้ไขไม่ได้อีก นำไปสร้างรอบสำรวจได้`
    : copiedFrom
      ? `รุ่น ${versionNumber} เป็นร่าง คัดลอกคำถามจากรุ่น ${copiedFrom} และจะบันทึกเมื่อยืนยัน`
      : `รุ่น ${versionNumber} เป็นร่างและจะบันทึกเมื่อยืนยัน`;

  return (
    <section aria-labelledby="editor-heading" className="card panel">
      <header className="panel-head">
        <div>
          <BackLink href="/surveys" label="รายการแบบสำรวจ" />
          <h1 id="editor-heading">{title.trim() || "แบบสำรวจใหม่"}</h1>
          <p role="status">{statusLine}</p>
        </div>
        <div className="panel-actions">
          {confirmed ? (
            <Link className="btn btn-text btn-fill" href="/rounds/new" id="create-round-link">
              สร้างรอบสำรวจ
            </Link>
          ) : (
            <button className="btn btn-text btn-fill" disabled={saving} onClick={confirmVersion} type="button">
              {saving ? "กำลังบันทึก..." : "ยืนยันรุ่น"}
            </button>
          )}
        </div>
      </header>
      {saveError && <p className="respond-alert" role="alert">{saveError}</p>}

      <div className="editor-grid">
        <div className="editor-main">
          {showErrors && problems.length > 0 && (
            <div aria-labelledby="editor-alert-title" className="form-alert" id={alertId} role="alert" tabIndex={-1}>
              <p id="editor-alert-title">
                <strong>ยังยืนยันรุ่นไม่ได้</strong> แก้รายการต่อไปนี้ก่อน
              </p>
              <ul>
                {problems.map((problem) => (
                  <li key={problem.message}>
                    <button
                      className="link-btn"
                      onClick={() => document.getElementById(problem.focusId)?.focus()}
                      type="button"
                    >
                      {problem.message}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <fieldset className="editor-fields" disabled={confirmed}>
            <legend className="sr-only">รายละเอียดและคำถามของแบบสำรวจ</legend>

            <div className="field">
              <label className="field-label" htmlFor={titleInputId}>
                ชื่อแบบสำรวจ
              </label>
              <input
                aria-invalid={isInvalid(titleInputId)}
                className="input"
                id={titleInputId}
                onChange={(event) => setTitle(event.target.value)}
                value={title}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="survey-description-input">
                คำอธิบาย (ไม่บังคับ)
              </label>
              <input
                className="input"
                id="survey-description-input"
                onChange={(event) => setDescription(event.target.value)}
                value={description}
              />
            </div>

            {questions.length > 0 ? (
              <ol className="q-list">
                {questions.map((question, index) => (
                  <li key={question.id}>
                    <QuestionCard
                      focusLater={focusLater}
                      index={index}
                      isInvalid={isInvalid}
                      onChange={updateQuestion}
                      onDuplicate={() => duplicateQuestion(index)}
                      onMove={(step) => moveQuestion(index, step)}
                      onRemove={() => removeQuestion(index)}
                      question={question}
                      total={questions.length}
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="q-empty">ยังไม่มีคำถาม เลือกชนิดคำถามด้านล่างเพื่อเพิ่ม</p>
            )}

            <div aria-labelledby="add-question-label" className="add-question" role="group">
              <p className="field-label" id="add-question-label">
                เพิ่มคำถาม
              </p>
              <div className="add-question-buttons">
                {addTypes.map((type) => (
                  <button className="btn btn-text" id={`add-${type}`} key={type} onClick={() => addQuestion(type)} type="button">
                    {questionTypeLabels[type]}
                  </button>
                ))}
              </div>
            </div>
          </fieldset>
        </div>

        <SurveyPreview description={description} questions={questions} title={title} />
      </div>
    </section>
  );
}

interface QuestionCardProps {
  question: SurveyQuestion;
  index: number;
  total: number;
  isInvalid: (id: string) => true | undefined;
  focusLater: (id: string) => void;
  onChange: (question: SurveyQuestion) => void;
  onMove: (step: -1 | 1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

function QuestionCard({
  question,
  index,
  total,
  isInvalid,
  focusLater,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
}: QuestionCardProps) {
  const id = question.id;

  return (
    <section aria-labelledby={`${id}-heading`} className="q">
      <header className="q-head">
        <h2 id={`${id}-heading`}>
          ข้อ {index + 1} {questionTypeLabels[question.type]}
        </h2>
        <div className="q-tools">
          <button className="tool-btn" disabled={index === 0} id={`${id}-up`} onClick={() => onMove(-1)} type="button">
            เลื่อนขึ้น
          </button>
          <button
            className="tool-btn"
            disabled={index === total - 1}
            id={`${id}-down`}
            onClick={() => onMove(1)}
            type="button"
          >
            เลื่อนลง
          </button>
          <button className="tool-btn" onClick={onDuplicate} type="button">
            ทำสำเนา
          </button>
          <button className="tool-btn" onClick={onRemove} type="button">
            ลบ
          </button>
        </div>
      </header>

      <div className="q-body">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-text`}>
            คำถาม
          </label>
          <input
            aria-invalid={isInvalid(`${id}-text`)}
            className="input"
            id={`${id}-text`}
            onChange={(event) => onChange({ ...question, text: event.target.value })}
            value={question.text}
          />
        </div>

        {question.type === "rating" && (
          <>
            <div className="field">
              <label className="field-label" htmlFor={`${id}-scale`}>
                จำนวนระดับ
              </label>
              <div className="select select-lg scale-select">
                <select
                  id={`${id}-scale`}
                  onChange={(event) =>
                    onChange({ ...question, levels: resizeLevels(question.levels, Number(event.target.value)) })
                  }
                  value={question.levels.length}
                >
                  {ratingScales.map((count) => (
                    <option key={count} value={count}>
                      {count} ระดับ
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </div>
            </div>

            <div aria-labelledby={`${id}-levels-label`} className="field levels-field" role="group">
              <p className="field-label" id={`${id}-levels-label`}>
                คำอธิบายแต่ละระดับ
              </p>
              <ol className="levels">
                {question.levels.map((label, level) => (
                  <li className="level-row" key={level}>
                    <span aria-hidden="true" className="level-num hatch tone-5">
                      {level + 1}
                    </span>
                    <input
                      aria-invalid={isInvalid(`${id}-level-${level}`)}
                      aria-label={`คำอธิบายระดับ ${level + 1}`}
                      className="input"
                      id={`${id}-level-${level}`}
                      onChange={(event) =>
                        onChange({
                          ...question,
                          levels: question.levels.map((item, i) => (i === level ? event.target.value : item)),
                        })
                      }
                      value={label}
                    />
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}

        {question.type === "choice" && (
          <div aria-labelledby={`${id}-options-label`} className="field levels-field" role="group">
            <p className="field-label" id={`${id}-options-label`}>
              ตัวเลือก
            </p>
            <ol className="levels">
              {question.options.map((option, optionIndex) => (
                <li className="level-row option-row" key={optionIndex}>
                  <span aria-hidden="true" className="level-num option-num">
                    {optionIndex + 1}
                  </span>
                  <input
                    aria-invalid={isInvalid(`${id}-option-${optionIndex}`)}
                    aria-label={`ตัวเลือกที่ ${optionIndex + 1}`}
                    className="input"
                    id={`${id}-option-${optionIndex}`}
                    onChange={(event) =>
                      onChange({
                        ...question,
                        options: question.options.map((item, i) => (i === optionIndex ? event.target.value : item)),
                      })
                    }
                    value={option}
                  />
                  <button
                    aria-label={`ลบตัวเลือกที่ ${optionIndex + 1}`}
                    className="tool-btn"
                    disabled={question.options.length <= 2}
                    onClick={() => {
                      onChange({ ...question, options: question.options.filter((_, i) => i !== optionIndex) });
                      focusLater(`${id}-option-${Math.max(0, optionIndex - 1)}`);
                    }}
                    type="button"
                  >
                    ลบ
                  </button>
                </li>
              ))}
            </ol>
            <button
              className="btn btn-sm add-option"
              id={`${id}-add-option`}
              onClick={() => {
                onChange({ ...question, options: [...question.options, ""] });
                focusLater(`${id}-option-${question.options.length}`);
              }}
              type="button"
            >
              <Icon name="plus-sm" />
              <span>เพิ่มตัวเลือก</span>
            </button>
          </div>
        )}

        {question.type === "text" && <p className="q-hint">ผู้ตอบพิมพ์คำตอบได้เอง</p>}

        <label className="check">
          <input
            checked={question.required}
            className="sr-only"
            onChange={(event) => onChange({ ...question, required: event.target.checked })}
            type="checkbox"
          />
          <span aria-hidden="true" className="check-box">
            <Icon name="tick" />
          </span>
          ต้องตอบข้อนี้
        </label>
      </div>
    </section>
  );
}
