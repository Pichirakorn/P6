import type { CSSProperties } from "react";
import type { SurveyDraft, SurveyQuestion } from "@/types/survey";

// "ตัวอย่างบนมือถือ" panel in the editor (Figma 04): how respondents will see the survey.
export function SurveyPreview({ title, description, questions }: SurveyDraft) {
  return (
    <aside aria-label="ตัวอย่างบนมือถือ" className="phone">
      <p className="phone-bar">ตัวอย่างบนมือถือ</p>
      <div className="phone-body">
        <h2 className="phone-title">{title.trim() || "ยังไม่ได้ตั้งชื่อแบบสำรวจ"}</h2>
        {description.trim() && <p className="phone-desc">{description}</p>}
        <div className="phone-questions">
          {questions.length === 0 ? (
            <p className="phone-empty">ยังไม่มีคำถาม</p>
          ) : (
            questions.map((question, index) => (
              <div className="phone-q" key={question.id}>
                <p className="phone-q-title">
                  {index + 1}. {question.text.trim() || "ยังไม่ได้ใส่คำถาม"}
                  {question.required && (
                    <>
                      {" "}
                      <span className="phone-required">(ต้องตอบ)</span>
                    </>
                  )}
                </p>
                <PreviewAnswer question={question} />
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}

function PreviewAnswer({ question }: { question: SurveyQuestion }) {
  if (question.type === "rating") {
    const count = question.levels.length;
    return (
      <>
        <div className="phone-scale" style={{ "--levels": count } as CSSProperties}>
          {question.levels.map((_, index) => (
            <span key={index}>{index + 1}</span>
          ))}
        </div>
        <div className="phone-ends">
          <span>{question.levels[0]}</span>
          <span>{question.levels[count - 1]}</span>
        </div>
      </>
    );
  }

  if (question.type === "choice") {
    return (
      <ul className="phone-options">
        {question.options.map((option, index) => (
          <li className={option.trim() ? undefined : "is-empty"} key={index}>
            {option.trim() || `ตัวเลือกที่ ${index + 1}`}
          </li>
        ))}
      </ul>
    );
  }

  return <p className="phone-answer">พิมพ์คำตอบ</p>;
}
