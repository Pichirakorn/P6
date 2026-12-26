"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { DashboardRound } from "@/types/api";

function ratingQuestions(round: DashboardRound) {
  let number = 0;
  return round.questions.flatMap((question) => {
    if (question.type !== "RATING" || question.averageScore === null) return [];
    number += 1;
    return [{
      id: question.id,
      code: question.code,
      text: question.text,
      no: number,
      average: question.averageScore,
    }];
  });
}

function Delta({ value, unit }: { value: number; unit: string }) {
  if (value === 0) return <p className="metric-delta same">เท่ากับรอบที่เทียบ</p>;
  if (value > 0) return <p className="metric-delta up">เพิ่ม {value} {unit} จากรอบที่เทียบ</p>;
  return (
    <p className="metric-delta down">
      <Icon name="trend-down" />
      ลด {Math.abs(value)} {unit} จากรอบที่เทียบ
    </p>
  );
}

function roundLabel(
  round: Pick<DashboardRound, "id" | "surveyTitle" | "respondentGroup">,
): string {
  return `${round.surveyTitle} · ${round.respondentGroup} (รอบ ${round.id})`;
}

export function RoundComparison({
  rounds,
  defaultCompareRoundId,
}: {
  rounds: DashboardRound[];
  defaultCompareRoundId: number | null;
}) {
  const eligibleRounds = rounds
    .filter((round) => round.responseCount >= 5)
    .map((round) => ({ ...round, questions: ratingQuestions(round) }))
    .filter((round) => round.questions.length > 0);
  const [currentId, setCurrentId] = useState(String(eligibleRounds[0]?.id ?? ""));
  const [compareId, setCompareId] = useState(String(defaultCompareRoundId ?? ""));

  if (eligibleRounds.length === 0) {
    const latestRound = rounds[0];
    return (
      <>
        <section aria-labelledby="score-chart-heading" className="card card-score">
          <header className="card-head">
            <div>
              <h2>คะแนนเฉลี่ยรายข้อ</h2>
              <p>ค่าเฉลี่ยจากคำตอบในฐานข้อมูล</p>
            </div>
          </header>
          <div aria-label="กราฟซ่อนจนกว่าจะมีผู้ตอบอย่างน้อย 5 คน" className="chart" role="img">
            <div className="chart-y">
              {[5, 4, 3, 2, 1, 0].map((value) => (
                <span key={value} style={{ bottom: `${value * 20}%` }}>{value}</span>
              ))}
            </div>
            <div className="chart-plot chart-empty">
              <p>กราฟจะแสดงเมื่อรอบสำรวจมีอย่างน้อย 5 คำตอบและมีคะแนนให้สรุป</p>
            </div>
          </div>
        </section>
        <section aria-label="สรุปผู้ตอบ" className="card card-metrics">
          <div className="metric">
            <p className="muted small">ผู้ตอบ</p>
            <p className="stat-number">{latestRound?.responseCount ?? "—"} คน</p>
          </div>
          <div className="metric">
            <p className="muted small">อัตราการตอบ</p>
            <p className="stat-number">
              {latestRound?.responseRate === null || latestRound?.responseRate === undefined
                ? "ไม่ทราบ"
                : `${latestRound.responseRate}%`}
            </p>
          </div>
          <div className="metric">
            <p className="muted small">ความเห็นปลายเปิด</p>
            <p className="stat-number">{latestRound?.textAnswerCount ?? "ซ่อน"} รายการ</p>
          </div>
        </section>
      </>
    );
  }

  const current = eligibleRounds.find((round) => String(round.id) === currentId) ?? eligibleRounds[0];
  const compareOptions = eligibleRounds.filter((round) => round.id !== current.id);
  const compare = compareOptions.find((round) => String(round.id) === compareId) ?? compareOptions[0];
  const average =
    current.questions.reduce((total, question) => total + question.average, 0) / current.questions.length;
  const lowest = current.questions.reduce((result, question) =>
    question.average < result.average ? question : result,
  );
  const responseRate = current.responseRate;
  const chartLabel = current.questions
    .map((question) => `ข้อ ${question.no} ${question.text}: ${question.average.toFixed(2)}`)
    .join(", ");

  return (
    <>
      <section aria-labelledby="score-chart-heading" className="card card-score">
        <header className="card-head">
          <div>
            <h2 id="score-chart-heading">คะแนนเฉลี่ยรายข้อ</h2>
            <p>ค่าเฉลี่ยจากคำตอบในฐานข้อมูล</p>
          </div>
          <p className="score-total">
            <span className="big-number">{average.toFixed(2)}</span>
            <span className="muted">จาก 5</span>
          </p>
        </header>

        <div className="score-filters">
          <div className="select select-current">
            <select
              aria-label="รอบที่แสดง"
              onChange={(event) => setCurrentId(event.target.value)}
              value={current.id}
            >
              {eligibleRounds.map((round) => (
                <option key={round.id} value={round.id}>{roundLabel(round)}</option>
              ))}
            </select>
            <Icon name="chevron" />
          </div>
          {compare && (
            <div className="select select-compare">
              <select
                aria-label="รอบที่ใช้เทียบ"
                onChange={(event) => setCompareId(event.target.value)}
                value={compare.id}
              >
                {compareOptions.map((round) => (
                  <option key={round.id} value={round.id}>เทียบ {roundLabel(round)}</option>
                ))}
              </select>
              <Icon name="chevron" />
            </div>
          )}
        </div>

        <div className="legend">
          <span><i className="swatch hatch tone-5" />รอบนี้</span>
          <span><i className="swatch hatch tone-1" />ข้อที่ต่ำสุด</span>
          {compare && <span><i className="swatch swatch-ghost" />{roundLabel(compare)}</span>}
        </div>

        <div aria-label={chartLabel} className="chart" role="img">
          <div className="chart-y">
            {[5, 4, 3, 2, 1, 0].map((value) => (
              <span key={value} style={{ bottom: `${value * 20}%` }}>{value}</span>
            ))}
          </div>
          <div
            className="chart-plot"
            style={{ gridTemplateColumns: `repeat(${current.questions.length}, minmax(0, 1fr))` }}
          >
            {current.questions.map((question) => {
              const compared = compare?.questions.find((item) => item.code === question.code);
              const tone = question.id === lowest.id ? "tone-1" : "tone-5";
              return (
                <div className="chart-group" key={question.id}>
                  {compared && (
                    <div className="bar-col bar-ghost" style={{ height: `${(compared.average / 5) * 100}%` }} />
                  )}
                  <div className="bar-col" style={{ height: `${(question.average / 5) * 100}%` }}>
                    <span className="bar-value">{question.average.toFixed(2)}</span>
                    <div className={`bar hatch ${tone}`} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="chart-x" style={{ gridTemplateColumns: `repeat(${current.questions.length}, minmax(0, 1fr))` }}>
            {current.questions.map((question) => (
              <div key={question.id}>
                <strong>ข้อ {question.no}</strong>
                <span>{question.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="สรุปผู้ตอบ" className="card card-metrics">
        <div className="metric">
          <p className="muted small">ผู้ตอบ</p>
          <p className="stat-number">{current.responseCount} คน</p>
          {compare && <Delta unit="คน" value={current.responseCount - compare.responseCount} />}
        </div>
        <div className="metric">
          <p className="muted small">อัตราการตอบ</p>
          <p className="stat-number">{responseRate === null ? "ไม่ทราบ" : `${responseRate}%`}</p>
          {compare && responseRate !== null && compare.responseRate !== null && (
            <Delta unit="จุด" value={responseRate - compare.responseRate} />
          )}
        </div>
        <div className="metric">
          <p className="muted small">คำตอบข้อความ</p>
          <p className="stat-number">{current.textAnswerCount ?? "ซ่อน"}</p>
          <p className="muted small">รอบที่มีคะแนนถึงเกณฑ์การแสดงผล</p>
        </div>
      </section>
    </>
  );
}
