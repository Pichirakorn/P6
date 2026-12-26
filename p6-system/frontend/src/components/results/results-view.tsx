"use client";

import Link from "next/link";
import { useState } from "react";
import { RoundStats } from "@/components/rounds/round-stats";
import { Icon } from "@/components/ui/icon";
import { scoreTone } from "@/lib/score";
import type { ChoiceResult, RatingResult, RoundResults } from "@/types/results";

interface ResultsViewProps {
  results: RoundResults[];
  initialRoundId: string;
}

// Results of one round (Figma 09). Every round's results come in at once, so switching rounds
// needs no request; the chosen round goes into the URL (?round=) so the page can be linked to.
export function ResultsView({ results, initialRoundId }: ResultsViewProps) {
  const [roundId, setRoundId] = useState(initialRoundId);
  const current = results.find((item) => item.roundId === roundId) ?? results[0];

  if (!current) {
    return (
      <section aria-labelledby="results-heading" className="card panel results">
        <h1 id="results-heading">ผลสำรวจ</h1>
        <p>ยังไม่มีรอบสำรวจที่มีคำตอบ</p>
      </section>
    );
  }

  const selectRound = (id: string) => {
    setRoundId(id);
    window.history.replaceState(null, "", `?round=${encodeURIComponent(id)}`);
  };

  const canReadComments = !current.hidden && current.comments > 0;

  return (
    <section aria-labelledby="results-heading" className="card panel results">
      <header className="panel-head">
        <div>
          <h1 id="results-heading">ผลสำรวจ</h1>
          <p>{current.description}</p>
        </div>
        <div className="panel-actions">
          {canReadComments ? (
            <Link
              className="btn btn-text btn-fill"
              href={`/responses/comments?round=${encodeURIComponent(current.roundId)}`}
            >
              อ่านความเห็น {current.comments} รายการ
            </Link>
          ) : (
            <span aria-disabled="true" className="btn btn-text btn-fill is-disabled">
              {current.hidden ? "ยังอ่านความเห็นไม่ได้" : "ไม่มีความเห็น"}
            </span>
          )}
        </div>
      </header>

      <label className="field-label" htmlFor="results-round">
        รอบสำรวจ
      </label>
      <div className="select select-lg results-round">
        <select id="results-round" onChange={(event) => selectRound(event.target.value)} value={current.roundId}>
          {results.map((item) => (
            <option key={item.roundId} value={item.roundId}>
              {item.roundName}
            </option>
          ))}
        </select>
        <Icon name="chevron" />
      </div>

      <RoundStats invited={current.invited} period={current.period} respondents={current.respondents} />

      {current.hidden ? (
        <div className="notice">
          <h2>ยังแสดงผลรายข้อไม่ได้</h2>
          <p>
            รอบนี้มีผู้ตอบ {current.respondents} คน น้อยกว่าขั้นต่ำ {current.minimumRespondents} คน
            ระบบจึงไม่แสดงผลรายข้อและความเห็น เพื่อไม่ให้ระบุตัวผู้ตอบได้
          </p>
          <Link className="btn btn-text" href="/import">
            นำเข้าคำตอบจากไฟล์
          </Link>
        </div>
      ) : (
        <>
          {current.ratings.length > 0 && <RatingSheet ratings={current.ratings} scale={current.scale} />}
          {current.choices.map((choice) => (
            <ChoiceBars choice={choice} key={choice.id} />
          ))}
          <section aria-labelledby="results-method-heading" className="results-method">
            <h2 className="section-title" id="results-method-heading">
              วิธีคำนวณ
            </h2>
            <p>
              ค่าเฉลี่ย = ผลรวมของ (คะแนน × จำนวนคนที่เลือก) หารด้วยจำนวนคนที่ตอบข้อนั้น{" "}
              <span className="nowrap">คนที่ไม่ตอบจะไม่ถูกนับเป็นศูนย์</span>
            </p>
          </section>
        </>
      )}
    </section>
  );
}

// One dot per person, then the count. Nobody: one faint ring, so the cell is not blank.
function DotCount({ count, className }: { count: number; className: string }) {
  return (
    <>
      <span aria-hidden="true" className="dots">
        {count === 0 ? (
          <i className="dot dot-none" />
        ) : (
          Array.from({ length: count }, (_, index) => <i className={`dot ${className}`} key={index} />)
        )}
      </span>
      <span className="dot-count">{count}</span>
    </>
  );
}

function RatingSheet({ ratings, scale }: { ratings: RatingResult[]; scale: RoundResults["scale"] }) {
  const levels = Math.max(...ratings.map((rating) => rating.levels));
  const scores = Array.from({ length: levels }, (_, index) => index + 1);

  return (
    <>
      <div className="result-sheet">
        <table className="sheet-table">
          <caption className="sr-only">จำนวนคนที่เลือกแต่ละคะแนน และค่าเฉลี่ยของแต่ละข้อ</caption>
          <thead>
            <tr>
              <th scope="col">คำถาม</th>
              {scores.map((score) => (
                <th key={score} scope="col">
                  {score}
                </th>
              ))}
              <th scope="col">ไม่ตอบ</th>
              <th scope="col">เฉลี่ย</th>
            </tr>
          </thead>
          <tbody>
            {ratings.map((rating) => (
              <tr className={rating.isLow ? "is-low" : undefined} key={rating.id}>
                <th scope="row">
                  {rating.text}
                  {rating.isLow && <span className="sr-only"> (ค่าเฉลี่ยต่ำกว่าระดับกลาง)</span>}
                </th>
                {scores.map((score) => (
                  <td key={score}>
                    {score <= rating.levels ? (
                      <DotCount className={`tone-${scoreTone(score, rating.levels)}`} count={rating.counts[score - 1]} />
                    ) : (
                      "–"
                    )}
                  </td>
                ))}
                <td>
                  <DotCount className="dot-skip" count={rating.skipped} />
                </td>
                <td className="sheet-average">{rating.average === null ? "–" : rating.average.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="results-legend">
        <li>
          <i aria-hidden="true" className="dot dot-any" />
          ผู้ตอบ 1 คน
        </li>
        <li>
          <i aria-hidden="true" className="dot dot-skip" />
          ไม่ตอบข้อนั้น (ไม่นำไปคิดค่าเฉลี่ย)
        </li>
        {scale && (
          <li>
            1 = {scale.lowest}, {scale.levels} = {scale.highest}
          </li>
        )}
      </ul>
    </>
  );
}

function ChoiceBars({ choice }: { choice: ChoiceResult }) {
  const headingId = `results-${choice.id}`;

  return (
    <section aria-labelledby={headingId} className="results-choice">
      <h2 className="section-title" id={headingId}>
        {choice.text}
      </h2>
      <p className="results-meta">
        ตอบข้อนี้ {choice.answered} คน ไม่ตอบ {choice.skipped} คน
      </p>
      <ul className="choice-bars">
        {choice.options.map((option) => (
          <li key={option.label}>
            <span>{option.label}</span>
            <span aria-hidden="true" className="choice-track">
              <span
                className="choice-fill hatch tone-5"
                style={{ width: `${choice.answered ? (option.count / choice.answered) * 100 : 0}%` }}
              />
            </span>
            <strong>{option.count} คน</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
