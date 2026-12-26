"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CopyLinkButton } from "@/components/ui/copy-link-button";
import { BackLink } from "@/components/ui/panel";
import { answerModeLabels, respondentPath } from "@/lib/round";
import type { Round } from "@/types/round";
import { RoundStats } from "./round-stats";
import { RoundStatus } from "./round-status";
import { api } from "@/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

interface RoundDetailProps {
  round: Round;
  surveyLabel: string;
  period: string;
}

// Round detail (Figma 06): numbers, the link to send, and the round settings.
// Opening or closing the round only changes this page; nothing is sent to the server yet.
export function RoundDetail({ round, surveyLabel, period }: RoundDetailProps) {
  const [status, setStatus] = useState(round.status);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);

  // Opening or closing swaps the buttons, so move focus to the one that replaces the pressed one.
  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const updateStatus = async (nextStatus: "open" | "closed", focusId: string) => {
    const message = nextStatus === "open"
      ? `เปิดรับคำตอบรอบ “${round.name}” ตอนนี้?`
      : `ปิดรอบ “${round.name}”? หลังปิดแล้วผู้ตอบจะส่งคำตอบไม่ได้อีก`;
    if (!window.confirm(message)) return;
    pendingFocus.current = focusId;
    setSaving(true);
    setSaveError(null);
    try {
      const { data: updated } = await api.patch<Round>(`/survey-rounds/${round.id}/status`, { status: nextStatus });
      setStatus(updated.status);
    } catch (error) {
      setSaveError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const openRound = () => void updateStatus("open", "round-close");
  const closeRound = () => void updateStatus("closed", "round-results");

  return (
    <section aria-labelledby="round-heading" className="card panel">
      <header className="panel-head">
        <div>
          <BackLink href="/rounds" label="รายการรอบสำรวจ" />
          <h1 id="round-heading">{round.name}</h1>
          <div className="round-state" role="status">
            <RoundStatus status={status} />
          </div>
        </div>
        <div className="panel-actions">
          {status === "draft" && (
            <button className="btn btn-text btn-fill" disabled={saving} id="round-open" onClick={openRound} type="button">
              เปิดรับคำตอบ
            </button>
          )}
          {status === "open" && (
            <button className="btn btn-text" disabled={saving} id="round-close" onClick={closeRound} type="button">
              ปิดรอบ
            </button>
          )}
          {status !== "draft" && (
            <Link className="btn btn-text btn-fill" href={`/responses?round=${round.id}`} id="round-results">
              ดูผล
            </Link>
          )}
        </div>
      </header>
      {saveError && <p className="respond-alert" role="alert">{saveError}</p>}

      <RoundStats invited={round.invited} period={period} respondents={round.respondents} />

      <div className="detail-grid">
        <section aria-labelledby="round-send-heading">
          <h2 className="section-title" id="round-send-heading">
            ส่งให้ผู้ตอบ
          </h2>
          <label className="field-label" htmlFor="round-link">
            ลิงก์แบบสำรวจ
          </label>
          <input
            aria-describedby="round-link-hint"
            className="input"
            id="round-link"
            onFocus={(event) => event.target.select()}
            readOnly
            value={round.link}
          />
          <p className="field-hint" id="round-link-hint">
            {status === "draft" ? "ลิงก์ใช้ได้เมื่อเปิดรับคำตอบแล้ว" : "เปิดลิงก์เพื่อดูแบบสำรวจ"}
          </p>
          <div className="round-link-actions">
            <CopyLinkButton className="btn btn-text btn-fill" path={round.link} />
            {/* Opens this app's respondent page (Figma 17), which also explains a draft or closed round. */}
            <Link className="btn btn-text" href={respondentPath(round)}>
              เปิดหน้าผู้ตอบ
            </Link>
          </div>
          <Image
            alt="QR code สำหรับเปิดแบบสำรวจ (ตัวอย่าง)"
            className="round-qr"
            height={190}
            loading="eager"
            src="/images/qr-sample.svg"
            width={190}
          />
        </section>

        <section aria-labelledby="round-settings-heading">
          <h2 className="section-title" id="round-settings-heading">
            การตั้งค่า
          </h2>
          <div className="table-scroll">
            <table className="table settings-table">
              <thead>
                <tr>
                  <th scope="col">รายการ</th>
                  <th scope="col">ค่า</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">แบบสำรวจ</th>
                  <td>
                    <Link className="table-link" href={`/surveys/${round.surveyId}`}>
                      {surveyLabel}
                    </Link>
                  </td>
                </tr>
                <tr>
                  <th scope="row">กลุ่มผู้ตอบ</th>
                  <td>{round.group}</td>
                </tr>
                <tr>
                  <th scope="row">โหมดการตอบ</th>
                  <td>{answerModeLabels[round.mode]}</td>
                </tr>
                <tr>
                  <th scope="row">คำชี้แจง</th>
                  <td className="pre-line">{round.instructions}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>
  );
}
