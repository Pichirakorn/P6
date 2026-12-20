"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { percent } from "@/lib/format";
import type { QuestionScore, SurveyRound } from "@/types/overview";

function averageOf(questions: QuestionScore[]): number {
  if (questions.length === 0) return 0;
  return questions.reduce((sum, question) => sum + question.average, 0) / questions.length;
}

function lowestOf(questions: QuestionScore[]): QuestionScore | undefined {
  return questions.reduce<QuestionScore | undefined>(
    (lowest, question) => (!lowest || question.average < lowest.average ? question : lowest),
    undefined,
  );
}

// "ลด 2 คน จากรอบที่เทียบ" / "เพิ่ม 2 คน จากรอบที่เทียบ"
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

// The score chart and the three numbers next to it both follow the two round pickers,
// so they share state here. Renders two cards that sit directly in the dashboard grid.
export function RoundComparison({
  rounds,
  defaultCompareRoundId,
}: {
  rounds: SurveyRound[];
  defaultCompareRoundId: string;
}) {
  const openRound = rounds.find((round) => round.isOpen) ?? rounds[0];
  const [currentId, setCurrentId] = useState(openRound.id);
  const [compareId, setCompareId] = useState(defaultCompareRoundId);

  const current = rounds.find((round) => round.id === currentId) ?? openRound;
  const compareOptions = rounds.filter((round) => round.id !== current.id);
  const compare = compareOptions.find((round) => round.id === compareId) ?? compareOptions[0];

  const lowest = lowestOf(current.questions);
  const rate = percent(current.respondents, current.invited);
  const chartLabel = current.questions
    .map((question) => `ข้อ ${question.no} ${question.text}: ${question.average.toFixed(2)}`)
    .join(", ");

  return (
    <>
      <Card className="card-score" label="คะแนนเฉลี่ยรายข้อ">
        <p className="score-total">
          <span className="big-number">{averageOf(current.questions).toFixed(2)}</span>
          <span className="muted">จาก 5</span>
        </p>
        <p className="muted small">คะแนนเฉลี่ยทุกข้อของรอบนี้</p>

        <div className="score-filters">
          <div className="select select-current">
            <select aria-label="รอบที่แสดง" onChange={(event) => setCurrentId(event.target.value)} value={current.id}>
              {rounds.map((round) => (
                <option key={round.id} value={round.id}>
                  {round.label}
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </div>
          {compare && (
            <div className="select select-compare">
              <select aria-label="รอบที่ใช้เทียบ" onChange={(event) => setCompareId(event.target.value)} value={compare.id}>
                {compareOptions.map((round) => (
                  <option key={round.id} value={round.id}>
                    เทียบ {round.label}
                  </option>
                ))}
              </select>
              <Icon name="chevron" />
            </div>
          )}
        </div>

        <div className="legend">
          <span>
            <i className="swatch hatch tone-5" />
            รอบนี้
          </span>
          <span>
            <i className="swatch hatch tone-1" />
            ข้อที่ต่ำสุด
          </span>
          {compare && (
            <span>
              <i className="swatch swatch-ghost" />
              {compare.label}
            </span>
          )}
        </div>

        <div aria-label={chartLabel} className="chart" role="img">
          <div className="chart-y">
            {[5, 4, 3, 2, 1, 0].map((value) => (
              <span key={value} style={{ bottom: `${value * 20}%` }}>
                {value}
              </span>
            ))}
          </div>
          <div className="chart-plot" style={{ gridTemplateColumns: `repeat(${current.questions.length}, minmax(0, 1fr))` }}>
            {current.questions.map((question) => {
              const ghost = compare?.questions.find((item) => item.no === question.no);
              const tone = question === lowest ? "tone-1" : "tone-5";
              return (
                <div className="chart-group" key={question.no}>
                  {ghost && <div className="bar-col bar-ghost" style={{ height: `${(ghost.average / 5) * 100}%` }} />}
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
              <div key={question.no}>
                <strong>ข้อ {question.no}</strong>
                <span>{question.text}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card className="card-metrics" label="สรุปผู้ตอบ">
        <div className="metric">
          <p className="muted small">ผู้ตอบ</p>
          <p className="stat-number">{current.respondents} คน</p>
          {compare && <Delta unit="คน" value={current.respondents - compare.respondents} />}
        </div>
        <div className="metric">
          <p className="muted small">อัตราการตอบ</p>
          <p className="stat-number">{rate}%</p>
          {compare && <Delta unit="จุด" value={rate - percent(compare.respondents, compare.invited)} />}
        </div>
        <div className="metric">
          <p className="muted small">ความเห็นปลายเปิด</p>
          <p className="stat-number">{current.openComments} รายการ</p>
          <p className="muted small">ยังไม่จัดหมวด {current.uncategorizedComments} รายการ</p>
        </div>
      </Card>
    </>
  );
}
