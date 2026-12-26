"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatThaiDate } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/services/api";
import type { Round } from "@/types/round";
import type { SurveyQuestion } from "@/types/survey";

type Step = "start" | "answer" | "done";
type Answer = number | string;

interface RespondentFormProps {
  round: Pick<Round, "id" | "group" | "status" | "mode" | "opensOn" | "closesOn" | "instructions">;
  surveyTitle: string;
  questions: SurveyQuestion[];
  token: string;
}

const isAnswered = (value: Answer | undefined) =>
  typeof value === "number" || (typeof value === "string" && value.trim() !== "");

// What a respondent sees (Figma 17: start, 17b: questions), on a phone first.
// Answers stay in this page: nothing is sent yet, so "ส่งคำตอบ" only shows the thank-you step.
export function RespondentForm({ round, surveyTitle, questions, token }: RespondentFormProps) {
  const [step, setStep] = useState<Step>("start");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [respondentCode, setRespondentCode] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const answeredCount = questions.filter((question) => isAnswered(answers[question.id])).length;
  const missing = questions.filter((question) => question.required && !isAnswered(answers[question.id]));
  const setAnswer = (id: string, value: Answer) => setAnswers((current) => ({ ...current, [id]: value }));

  const goTo = (next: Step, focusId: string) => {
    setStep(next);
    pendingFocus.current = focusId;
    window.scrollTo(0, 0);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (missing.length > 0) {
      setAttempted(true);
      pendingFocus.current = `answer-${missing[0].id}-0`;
      return;
    }
    if (round.mode === "identified" && !respondentCode.trim()) {
      setAttempted(true);
      setSubmitError("กรอกรหัสผู้ตอบก่อนส่งคำตอบ");
      document.getElementById("respondent-code")?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.post("/survey-rounds/public/responses", {
        token,
        respondentCode: round.mode === "identified" ? respondentCode.trim() : null,
        answers: Object.entries(answers).map(([questionId, value]) => ({ questionId, value })),
      });
      goTo("done", "respond-done");
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const note =
    round.mode === "anonymous"
      ? { title: "ตอบแบบนิรนาม", text: "ระบบไม่เก็บชื่อ อีเมล หรือรหัสของคุณ" }
      : { title: "ตอบแบบระบุตัวตน", text: "ระบบเก็บรหัสผู้ตอบไว้กับคำตอบ และแสดงผลเป็นภาพรวมของกลุ่ม" };

  return (
    <div className="respond-card">
      <header className="respond-brand">
        <span className="respond-brand-name">
          <Image alt="" height={34} src="/icons/logo.svg" width={34} />
          แบบสำรวจเพื่อพัฒนาหลักสูตร
        </span>
        <ThemeToggle />
      </header>

      <h1 id="respond-title" tabIndex={-1}>
        {surveyTitle}
      </h1>

      {step === "start" && (
        <>
          <p className="respond-meta">
            สำหรับ <strong>{round.group}</strong> มี <strong>{questions.length}</strong> ข้อ ตอบได้ถึง{" "}
            <strong className="nowrap">{formatThaiDate(round.closesOn)}</strong>
          </p>
          <p className="respond-intro">{round.instructions}</p>
          <aside className="side-note respond-note">
            <h2>{note.title}</h2>
            <p>{note.text}</p>
          </aside>
          {round.status === "open" ? (
            <button className="btn btn-text btn-fill respond-start" onClick={() => goTo("answer", "respond-title")} type="button">
              เริ่มตอบ
            </button>
          ) : (
            <p className="respond-closed" role="status">
              {round.status === "draft"
                ? `ยังไม่เปิดรับคำตอบ เปิดวันที่ ${formatThaiDate(round.opensOn)}`
                : `รอบนี้ปิดรับคำตอบแล้ว เมื่อ ${formatThaiDate(round.closesOn)}`}
            </p>
          )}
        </>
      )}

      {step === "answer" && (
        <>
          <div className="respond-progress">
            <span aria-hidden="true" className="respond-progress-bar">
              {/* Fills from the left by count, like a progress bar (Figma 17b) */}
              {questions.map((question, index) => (
                <i className={index < answeredCount ? "is-on" : undefined} key={question.id} />
              ))}
            </span>
            <p>
              ตอบแล้ว <strong>{answeredCount}</strong> จาก <strong>{questions.length}</strong> ข้อ
            </p>
          </div>

          <form noValidate onSubmit={submit}>
            {round.mode === "identified" && (
              <label className="field-label" htmlFor="respondent-code">
                รหัสผู้ตอบ
                <input
                  aria-required="true"
                  className="input"
                  id="respondent-code"
                  onChange={(event) => setRespondentCode(event.target.value)}
                  value={respondentCode}
                />
              </label>
            )}
            {questions.map((question, index) => (
              <Question
                error={attempted && missing.includes(question)}
                key={question.id}
                number={index + 1}
                onAnswer={(value) => setAnswer(question.id, value)}
                question={question}
                value={answers[question.id]}
              />
            ))}

            {attempted && missing.length > 0 && (
              <p className="respond-alert" role="alert">
                ยังไม่ได้ตอบข้อ {missing.map((question) => questions.indexOf(question) + 1).join(", ")} ซึ่งต้องตอบ
              </p>
            )}
            {submitError && <p className="respond-alert" role="alert">{submitError}</p>}
            <button className="btn btn-fill public-wide-btn respond-submit" disabled={submitting} type="submit">
              {submitting ? "กำลังส่ง..." : "ส่งคำตอบ"}
            </button>
          </form>
        </>
      )}

      {step === "done" && (
        <div className="notice respond-done">
          <h2 id="respond-done" tabIndex={-1}>
            ส่งคำตอบแล้ว
          </h2>
          <p>ขอบคุณที่ช่วยพัฒนาหลักสูตร คำตอบของคุณจะแสดงรวมกับผู้ตอบคนอื่นเท่านั้น ปิดหน้านี้ได้เลย</p>
        </div>
      )}

      <p className="respond-demo">
        <span className="demo-badge">DEMO</span> หน้านี้คือสิ่งที่ผู้ตอบเห็น{" "}
        <Link href={`/rounds/${round.id}`}>กลับไปหลังบ้าน</Link>
      </p>
    </div>
  );
}

interface QuestionProps {
  question: SurveyQuestion;
  number: number;
  value: Answer | undefined;
  error: boolean;
  onAnswer: (value: Answer) => void;
}

function Question({ question, number, value, error, onAnswer }: QuestionProps) {
  const errorId = `answer-${question.id}-error`;
  const title = (
    <>
      {number}. {question.text}
      {question.required && (
        <>
          {" "}
          <span className="respond-q-required">(ต้องตอบ)</span>
        </>
      )}
    </>
  );
  const errorText = error && (
    <p className="respond-q-error" id={errorId}>
      ต้องตอบข้อนี้
    </p>
  );

  if (question.type === "text") {
    return (
      <div className="respond-q">
        <label className="respond-q-title" htmlFor={`answer-${question.id}-0`}>
          {title}
        </label>
        <textarea
          aria-describedby={`answer-${question.id}-hint${error ? ` ${errorId}` : ""}`}
          aria-invalid={error || undefined}
          className="input textarea"
          id={`answer-${question.id}-0`}
          onChange={(event) => onAnswer(event.target.value)}
          value={typeof value === "string" ? value : ""}
        />
        <p className="respond-hint" id={`answer-${question.id}-hint`}>
          ไม่ต้องใส่ชื่อหรือข้อมูลที่ระบุตัวบุคคล
        </p>
        {errorText}
      </div>
    );
  }

  const options = question.type === "rating" ? question.levels : question.options;

  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="respond-q">
      <legend className="respond-q-title">{title}</legend>
      {question.type === "rating" ? (
        <>
          <div className="respond-scale" style={{ "--levels": options.length } as CSSProperties}>
            {options.map((level, index) => (
              <label className="respond-scale-option" key={level}>
                <input
                  checked={value === index + 1}
                  className="sr-only"
                  id={`answer-${question.id}-${index}`}
                  name={question.id}
                  onChange={() => onAnswer(index + 1)}
                  type="radio"
                  value={index + 1}
                />
                <span aria-hidden="true">{index + 1}</span>
                <span className="sr-only">{`${index + 1} ${level}`}</span>
              </label>
            ))}
          </div>
          {/* The radios already carry these words, so this row is for sighted users only. */}
          <p aria-hidden="true" className="respond-scale-labels">
            <span>{options[0]}</span>
            <span className="respond-scale-chosen">{typeof value === "number" ? options[value - 1] : ""}</span>
            <span>{options[options.length - 1]}</span>
          </p>
        </>
      ) : (
        <div className="respond-choices">
          {options.map((option, index) => (
            <label className="choice-card" key={option}>
              <input
                checked={value === option}
                className="sr-only"
                id={`answer-${question.id}-${index}`}
                name={question.id}
                onChange={() => onAnswer(option)}
                type="radio"
                value={option}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      )}
      {errorText}
    </fieldset>
  );
}
