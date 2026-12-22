"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FormField } from "@/components/forms/form-field";
import { Icon } from "@/components/ui/icon";
import { BackLink } from "@/components/ui/panel";
import { answerModeDescriptions } from "@/lib/round";
import type { AnswerMode, SurveyVersionOption } from "@/types/round";

interface RoundFormProps {
  options: SurveyVersionOption[];
  groups: string[];
  initialVersion: string;
  defaults: { opensOn: string; closesOn: string; instructions: string };
}

type Field = "name" | "invited" | "opensOn" | "closesOn";
const fieldIds: Record<Field, string> = {
  name: "round-name",
  invited: "round-invited",
  opensOn: "round-opens",
  closesOn: "round-closes",
};
const fieldOrder: Field[] = ["name", "invited", "opensOn", "closesOn"];
const modes: AnswerMode[] = ["anonymous", "identified"];

// aria-describedby for a control: its hint and, when shown, its error.
const describedBy = (id: string, hint: boolean, error?: string) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

// New round (Figma 07). Nothing is sent to the server yet: after "สร้างรอบสำรวจ"
// the page confirms the round, but it does not appear in the list.
export function RoundForm({ options, groups, initialVersion, defaults }: RoundFormProps) {
  const [version, setVersion] = useState(initialVersion);
  const [name, setName] = useState("");
  const [group, setGroup] = useState(groups[0]);
  const [invited, setInvited] = useState("");
  const [opensOn, setOpensOn] = useState(defaults.opensOn);
  const [closesOn, setClosesOn] = useState(defaults.closesOn);
  const [mode, setMode] = useState<AnswerMode>("anonymous");
  const [instructions, setInstructions] = useState(defaults.instructions);
  const [attempted, setAttempted] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const problems: Partial<Record<Field, string>> = {};
  if (!name.trim()) problems.name = "ใส่ชื่อรอบ";
  const invitedText = invited.trim();
  if (invitedText && (!/^\d+$/.test(invitedText) || Number(invitedText) < 1)) {
    problems.invited = "ใส่จำนวนเต็มตั้งแต่ 1 ขึ้นไป หรือเว้นว่าง";
  }
  if (!opensOn) problems.opensOn = "เลือกวันเปิด";
  if (!closesOn) problems.closesOn = "เลือกวันปิด";
  else if (opensOn && closesOn < opensOn) problems.closesOn = "วันปิดต้องไม่ก่อนวันเปิด";

  // Errors appear only after the first try, then follow the input as it is fixed.
  const error = (field: Field) => (attempted ? problems[field] : undefined);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const firstProblem = fieldOrder.find((field) => problems[field]);
    if (firstProblem) {
      setAttempted(true);
      document.getElementById(fieldIds[firstProblem])?.focus();
      return;
    }
    pendingFocus.current = "round-created";
    setCreated(name.trim());
  };

  const startAgain = () => {
    setName("");
    setInvited("");
    setAttempted(false);
    setCreated(null);
    pendingFocus.current = fieldIds.name;
  };

  return (
    <section aria-labelledby="round-form-heading" className="card panel">
      <header className="panel-head">
        <div>
          <BackLink href="/rounds" label="รายการรอบสำรวจ" />
          <h1 id="round-form-heading">สร้างรอบสำรวจ</h1>
        </div>
      </header>

      {created ? (
        <div className="notice">
          <h2 id="round-created" tabIndex={-1}>
            สร้างรอบ “{created}” เป็นร่างแล้ว
          </h2>
          <p>ต้นแบบนี้ยังไม่บันทึกลงระบบ รอบนี้จึงยังไม่ขึ้นในรายการรอบสำรวจ</p>
          <div className="form-actions">
            <Link className="btn btn-text btn-fill" href="/rounds">
              กลับไปรายการรอบสำรวจ
            </Link>
            <button className="btn btn-text" onClick={startAgain} type="button">
              สร้างอีกรอบ
            </button>
          </div>
        </div>
      ) : (
        <form className="round-form" noValidate onSubmit={submit}>
          <FormField hint="เลือกได้เฉพาะรุ่นที่ยืนยันแล้ว" id="round-survey" label="แบบสำรวจที่ใช้">
            <div className="select select-lg">
              <select
                aria-describedby="round-survey-hint"
                id="round-survey"
                onChange={(event) => setVersion(event.target.value)}
                value={version}
              >
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Icon name="chevron" />
            </div>
          </FormField>

          <FormField error={error("name")} hint="เช่น นักศึกษา ต้นภาค 2/2569" id={fieldIds.name} label="ชื่อรอบ">
            <input
              aria-describedby={describedBy(fieldIds.name, true, error("name"))}
              aria-invalid={error("name") ? true : undefined}
              aria-required="true"
              className="input"
              id={fieldIds.name}
              onChange={(event) => setName(event.target.value)}
              value={name}
            />
          </FormField>

          <div className="form-row">
            <FormField id="round-group" label="กลุ่มผู้ตอบ">
              <div className="select select-lg">
                <select id="round-group" onChange={(event) => setGroup(event.target.value)} value={group}>
                  {groups.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <Icon name="chevron" />
              </div>
            </FormField>

            <FormField
              error={error("invited")}
              hint="เว้นว่างถ้าไม่ทราบ ระบบจะไม่คำนวณอัตราการตอบ"
              id={fieldIds.invited}
              label="จำนวนผู้ได้รับเชิญ"
            >
              <input
                aria-describedby={describedBy(fieldIds.invited, true, error("invited"))}
                aria-invalid={error("invited") ? true : undefined}
                className="input"
                id={fieldIds.invited}
                inputMode="numeric"
                onChange={(event) => setInvited(event.target.value)}
                value={invited}
              />
            </FormField>
          </div>

          <div className="form-row">
            <FormField error={error("opensOn")} id={fieldIds.opensOn} label="วันเปิด">
              <input
                aria-describedby={describedBy(fieldIds.opensOn, false, error("opensOn"))}
                aria-invalid={error("opensOn") ? true : undefined}
                aria-required="true"
                className="input"
                id={fieldIds.opensOn}
                onChange={(event) => setOpensOn(event.target.value)}
                type="date"
                value={opensOn}
              />
            </FormField>
            <FormField error={error("closesOn")} id={fieldIds.closesOn} label="วันปิด">
              <input
                aria-describedby={describedBy(fieldIds.closesOn, false, error("closesOn"))}
                aria-invalid={error("closesOn") ? true : undefined}
                aria-required="true"
                className="input"
                id={fieldIds.closesOn}
                min={opensOn || undefined}
                onChange={(event) => setClosesOn(event.target.value)}
                type="date"
                value={closesOn}
              />
            </FormField>
          </div>

          <fieldset className="choice-group">
            <legend className="field-label">โหมดการตอบ</legend>
            {modes.map((item) => (
              <label className="choice-card" key={item}>
                <input
                  checked={mode === item}
                  className="sr-only"
                  name="round-mode"
                  onChange={() => setMode(item)}
                  type="radio"
                  value={item}
                />
                <span>{answerModeDescriptions[item]}</span>
              </label>
            ))}
          </fieldset>

          <FormField id="round-instructions" label="คำชี้แจงก่อนตอบ">
            <textarea
              className="input textarea"
              id="round-instructions"
              onChange={(event) => setInstructions(event.target.value)}
              value={instructions}
            />
          </FormField>

          <div className="form-actions">
            <button className="btn btn-text btn-fill" type="submit">
              สร้างรอบสำรวจ
            </button>
            <Link className="btn btn-quiet" href="/rounds">
              ยกเลิก
            </Link>
          </div>
        </form>
      )}
    </section>
  );
}
