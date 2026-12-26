"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/icon";
import { ScoreMeter } from "@/components/ui/score-meter";
import { formatThaiDate, thaiYear } from "@/lib/format";
import type { DashboardQuestion, DashboardRound } from "@/types/api";

// Scale assumed while the API does not send each question's levels yet.
const defaultLevels = 5;
const allYears = "all";

// Rounds that may share one chart and one average: same survey, same version, same scale (FR-03.05).
interface SurveyGroup {
  key: string;
  label: string;
  versionKnown: boolean;
  // Distinct levels of the rating questions, smallest first. Empty while the API does not send them.
  levels: number[];
  // Oldest round first.
  rounds: DashboardRound[];
}

type RoundScore =
  | { kind: "score"; value: number }
  // Fewer respondents than the minimum: the score is hidden.
  | { kind: "hidden" }
  // Rating questions on different scales: their scores are never one number.
  | { kind: "mixed" }
  // No scored answers yet.
  | { kind: "none" };

interface ShownRound {
  round: DashboardRound;
  score: RoundScore;
}

function ratingQuestions(round: DashboardRound): DashboardQuestion[] {
  return round.questions.filter((question) => question.type === "RATING");
}

function knownLevels(question: DashboardQuestion): number | null {
  const levels = question.levels;
  return typeof levels === "number" && Number.isInteger(levels) && levels > 0 ? levels : null;
}

function scaleLevels(round: DashboardRound): number[] {
  const levels = new Set<number>();
  for (const question of ratingQuestions(round)) {
    const count = knownLevels(question);
    if (count !== null) levels.add(count);
  }
  return [...levels].sort((a, b) => a - b);
}

function scaleText(levels: number[]): string {
  if (levels.length === 0) return "ไม่ทราบมาตรวัด";
  if (levels.length > 1) return "หลายมาตรวัด";
  return `มาตรวัด ${levels[0]} ระดับ`;
}

// Rounds without an opening date go last.
function openTime(round: DashboardRound): number {
  const time = round.openAt ? Date.parse(round.openAt) : Number.NaN;
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

// One option per survey version and scale, in the order the rounds come (the current round's survey first).
function surveyGroups(rounds: DashboardRound[]): SurveyGroup[] {
  const groups = new Map<string, SurveyGroup>();
  for (const round of rounds) {
    // A draft round has no answers yet, and a round without rating questions has no score to chart.
    if (round.status === "DRAFT" || ratingQuestions(round).length === 0) continue;
    const version = typeof round.surveyVersion === "number" ? round.surveyVersion : null;
    const levels = scaleLevels(round);
    const key = JSON.stringify([round.surveyTitle, version, levels]);
    const group = groups.get(key) ?? {
      key,
      label: version === null ? round.surveyTitle : `${round.surveyTitle} รุ่น ${version}`,
      versionKnown: version !== null,
      levels,
      rounds: [],
    };
    group.rounds.push(round);
    groups.set(key, group);
  }

  const list = [...groups.values()];
  return list.map((group) => ({
    ...group,
    // The same survey version on two scales: the option names its scale.
    label: list.some((other) => other !== group && other.label === group.label)
      ? `${group.label} · ${scaleText(group.levels)}`
      : group.label,
    rounds: [...group.rounds].sort((a, b) => openTime(a) - openTime(b) || a.id - b.id),
  }));
}

function latestYear(rounds: DashboardRound[]): number | null {
  let latest: number | null = null;
  for (const round of rounds) {
    const year = thaiYear(round.openAt);
    if (year !== null && (latest === null || year > latest)) latest = year;
  }
  return latest;
}

// Buddhist-era years of the rounds' opening dates (Thai time), newest first.
function yearOptions(group: SurveyGroup): number[] {
  const years = new Set<number>();
  for (const round of group.rounds) {
    const year = thaiYear(round.openAt);
    if (year !== null) years.add(year);
  }
  return [...years].sort((a, b) => b - a);
}

// The latest year with answers, else the latest year with a round, else every year.
function defaultYear(group: SurveyGroup | undefined): string {
  if (!group) return allYears;
  const year =
    latestYear(group.rounds.filter((round) => round.responseCount > 0)) ?? latestYear(group.rounds);
  return year === null ? allYears : String(year);
}

function roundScore(round: DashboardRound, group: SurveyGroup, minimumRespondents: number): RoundScore {
  if (round.responseCount < minimumRespondents) return { kind: "hidden" };
  if (group.levels.length > 1) return { kind: "mixed" };
  if (round.averageScore === null) return { kind: "none" };
  return { kind: "score", value: round.averageScore };
}

// Average of the rounds' averages, each weighted by its scored answers, so a round with more answers
// counts for more. Respondents are the weight while the API does not send scoredAnswerCount.
function overallAverage(shown: ShownRound[]) {
  const scored = shown.flatMap(({ round, score }) =>
    score.kind === "score" ? [{ round, value: score.value }] : [],
  );
  const byScoredAnswers = scored.every(({ round }) => typeof round.scoredAnswerCount === "number");
  let total = 0;
  let weight = 0;
  for (const { round, value } of scored) {
    const roundWeight = byScoredAnswers ? (round.scoredAnswerCount ?? 0) : round.responseCount;
    total += value * roundWeight;
    weight += roundWeight;
  }
  return weight > 0 ? { value: total / weight, rounds: scored.length, byScoredAnswers } : null;
}

function tabLabel({ round, score }: ShownRound, max: number, minimumRespondents: number): string {
  const name = `${round.name} ${round.respondentGroup}`;
  switch (score.kind) {
    case "score":
      return `${name}: คะแนนเฉลี่ย ${score.value.toFixed(2)} จาก ${max}`;
    case "hidden":
      return `${name}: ซ่อนคะแนน ผู้ตอบ ${round.responseCount} คน ไม่ถึง ${minimumRespondents} คน`;
    case "mixed":
      return `${name}: ข้อคำถามใช้มาตรวัดต่างกัน ไม่รวมคะแนน`;
    case "none":
      return `${name}: ยังไม่มีคะแนน`;
  }
}

// The bars and round names scroll sideways when the rounds do not fit; the score axis stays put.
// Each column keeps a minimum width (--chart-column-min in dashboard.css), and the chosen bar is
// scrolled into view when the chart opens or the choice changes.
function ChartScroller({
  columns,
  selectedId,
  children,
}: {
  columns: number;
  selectedId: number;
  children: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = scroller.current;
    const tab = box?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!box || !tab) return;
    // Scroll only this box, never the page; leave it alone when the bar is already in view.
    // The margin keeps the focus ring and the round name clear of the box edge.
    const margin = 8;
    const start = tab.offsetLeft - margin;
    const end = tab.offsetLeft + tab.offsetWidth + margin;
    if (start < box.scrollLeft) box.scrollLeft = start;
    else if (end > box.scrollLeft + box.clientWidth) box.scrollLeft = end - box.clientWidth;
  }, [columns, selectedId]);

  return (
    <div className="chart-scroll" ref={scroller}>
      <div className="chart-track" style={{ "--rounds": columns } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}

function Delta({ value, unit }: { value: number; unit: string }) {
  if (value === 0) return <p className="metric-delta same">เท่ากับรอบก่อนหน้า</p>;
  if (value > 0) return <p className="metric-delta up">เพิ่ม {value} {unit} จากรอบก่อนหน้า</p>;
  return (
    <p className="metric-delta down">
      <Icon name="trend-down" />
      ลด {Math.abs(value)} {unit} จากรอบก่อนหน้า
    </p>
  );
}

function EmptyScore({ headingId, latestRound }: { headingId: string; latestRound?: DashboardRound }) {
  return (
    <>
      <section aria-labelledby={headingId} className="card card-score">
        <header className="card-head">
          <div>
            <h2 id={headingId}>คะแนนเฉลี่ยรายรอบ</h2>
            <p>ค่าเฉลี่ยจากคำตอบในฐานข้อมูล</p>
          </div>
        </header>
        <div className="chart">
          <div aria-hidden="true" className="chart-y">
            {[5, 4, 3, 2, 1, 0].map((value) => (
              <span key={value} style={{ bottom: `${value * 20}%` }}>{value}</span>
            ))}
          </div>
          <div className="chart-plot chart-empty">
            <p>กราฟจะแสดงเมื่อมีรอบสำรวจที่เปิดแล้วและมีข้อคำถามแบบให้คะแนน</p>
          </div>
        </div>
      </section>
      <section aria-label="สรุปผู้ตอบ" className="card card-metrics">
        <div className="metric">
          <p className="muted small">ผู้ตอบ</p>
          <p className="stat-number">{latestRound ? `${latestRound.responseCount} คน` : "—"}</p>
        </div>
        <div className="metric">
          <p className="muted small">อัตราการตอบ</p>
          <p className="stat-number">
            {!latestRound ? "—" : latestRound.responseRate === null ? "ไม่ทราบ" : `${latestRound.responseRate}%`}
          </p>
        </div>
        <div className="metric">
          <p className="muted small">คำตอบข้อความ</p>
          <p className="stat-number">
            {!latestRound ? "—" : latestRound.textAnswerCount ?? "ซ่อน"}
          </p>
        </div>
      </section>
    </>
  );
}

export function RoundComparison({
  rounds,
  minimumRespondents,
}: {
  rounds: DashboardRound[];
  minimumRespondents: number;
}) {
  const id = useId();
  const groups = surveyGroups(rounds);
  const [groupKey, setGroupKey] = useState(groups[0]?.key ?? "");
  const [year, setYear] = useState(() => defaultYear(groups[0]));
  const [roundId, setRoundId] = useState<number | null>(null);
  const tabs = useRef(new Map<number, HTMLButtonElement | null>());
  const headingId = `${id}-heading`;

  const group = groups.find((item) => item.key === groupKey) ?? groups[0];
  if (!group) return <EmptyScore headingId={headingId} latestRound={rounds[0]} />;

  const years = yearOptions(group);
  const shownYear = year === allYears || years.includes(Number(year)) ? year : defaultYear(group);
  const shown: ShownRound[] = group.rounds
    .filter((round) => shownYear === allYears || thaiYear(round.openAt) === Number(shownYear))
    .map((round) => ({ round, score: roundScore(round, group, minimumRespondents) }));
  if (shown.length === 0) return <EmptyScore headingId={headingId} latestRound={rounds[0]} />;

  // The latest round is chosen until the user picks another bar.
  const found = shown.findIndex(({ round }) => round.id === roundId);
  const selectedIndex = found === -1 ? shown.length - 1 : found;
  const selected = shown[selectedIndex];
  // "From the previous round" compares only with the respondent group's own previous round
  // of this survey version, in any year. A group's first round shows no change.
  const previous =
    group.rounds
      .slice(0, group.rounds.findIndex((round) => round.id === selected.round.id))
      .filter((round) => round.respondentGroup === selected.round.respondentGroup)
      .at(-1) ?? null;

  const max = group.levels.at(-1) ?? defaultLevels;
  const mixed = group.levels.length > 1;
  const overall = overallAverage(shown);
  const hiddenCount = shown.filter(({ score }) => score.kind === "hidden").length;
  const yearText = shownYear === allYears ? "ทุกปี" : `ปี ${shownYear}`;
  const summary = mixed
    ? "ข้อคำถามใช้มาตรวัดต่างกัน จึงไม่รวมเป็นคะแนนเดียว ดูคะแนนรายข้อของแต่ละรอบแทน"
    : overall
      ? `เฉลี่ยรวม ${overall.rounds} รอบใน${yearText} ถ่วงน้ำหนักตาม${
          overall.byScoredAnswers ? "จำนวนคำตอบที่มีคะแนน" : "จำนวนผู้ตอบ"
        }${hiddenCount > 0 ? ` ไม่นับ ${hiddenCount} รอบที่ซ่อนคะแนน` : ""}`
      : hiddenCount === shown.length
        ? `ทุกรอบใน${yearText}มีผู้ตอบไม่ถึง ${minimumRespondents} คน จึงซ่อนคะแนน`
        : `ยังไม่มีคะแนนให้สรุปใน${yearText}`;
  const columns = `repeat(${shown.length}, minmax(0, 1fr))`;
  const ticks = Array.from({ length: max + 1 }, (_, index) => max - index);

  // Tab pattern: arrow keys, Home and End move between bars and open the one reached.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const next =
      event.key === "ArrowRight"
        ? (selectedIndex + 1) % shown.length
        : event.key === "ArrowLeft"
          ? (selectedIndex - 1 + shown.length) % shown.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? shown.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    const target = shown[next].round;
    setRoundId(target.id);
    tabs.current.get(target.id)?.focus();
  };

  const responseRate = selected.round.responseRate;

  return (
    <>
      <section aria-labelledby={headingId} className="card card-score">
        <header className="card-head">
          <div>
            <h2 id={headingId}>คะแนนเฉลี่ยรายรอบ</h2>
            <p>{summary}</p>
          </div>
          <p className="score-total">
            {overall ? (
              <>
                <span className="big-number">{overall.value.toFixed(2)}</span>
                <span className="muted">จาก {max}</span>
              </>
            ) : (
              <span className="big-number">{!mixed && hiddenCount === shown.length ? "ซ่อน" : "—"}</span>
            )}
          </p>
        </header>

        <div className="score-filters">
          <div className="select select-survey">
            <select
              aria-label="แบบสำรวจ"
              onChange={(event) => {
                setGroupKey(event.target.value);
                setYear(defaultYear(groups.find((item) => item.key === event.target.value)));
                setRoundId(null);
              }}
              value={group.key}
            >
              {groups.map((item) => (
                <option key={item.key} value={item.key}>{item.label}</option>
              ))}
            </select>
            <Icon name="chevron" />
          </div>
          <div className="select select-year">
            <select aria-label="ปี พ.ศ. ที่เปิดรอบ" onChange={(event) => setYear(event.target.value)} value={shownYear}>
              <option value={allYears}>ทุกปี</option>
              {years.map((item) => (
                <option key={item} value={item}>ปี {item}</option>
              ))}
            </select>
            <Icon name="chevron" />
          </div>
        </div>

        <div className="legend">
          {hiddenCount > 0 && <span>“ซ่อน” คือรอบที่ผู้ตอบไม่ถึง {minimumRespondents} คน</span>}
          <span>เลือกแท่งเพื่อดูคะแนนรายข้อของรอบนั้น</span>
        </div>
        {!group.versionKnown && (
          <p className="muted small chart-note">ยังไม่ทราบรุ่นของแบบสำรวจ จึงรวมรอบที่ใช้แบบสำรวจชื่อเดียวกัน</p>
        )}

        <div className="chart">
          <div aria-hidden="true" className="chart-y">
            {ticks.map((value) => (
              <span key={value} style={{ bottom: `${(value / max) * 100}%` }}>{value}</span>
            ))}
          </div>
          <ChartScroller columns={shown.length} selectedId={selected.round.id}>
            <div
              aria-label="คะแนนเฉลี่ยแต่ละรอบ"
              className="chart-plot"
              role="tablist"
              style={{ gridTemplateColumns: columns, backgroundSize: `100% ${220 / max}px` }}
            >
              {shown.map((item) => {
                const { round, score } = item;
                const isSelected = round.id === selected.round.id;
                return (
                  <button
                    aria-controls={`${id}-panel`}
                    aria-label={tabLabel(item, max, minimumRespondents)}
                    aria-selected={isSelected}
                    className="chart-group"
                    id={`${id}-tab-${round.id}`}
                    key={round.id}
                    onClick={() => setRoundId(round.id)}
                    onKeyDown={onKeyDown}
                    ref={(element) => {
                      tabs.current.set(round.id, element);
                    }}
                    role="tab"
                    tabIndex={isSelected ? 0 : -1}
                    type="button"
                  >
                    {score.kind === "score" ? (
                      <span className="bar-col" style={{ height: `${(score.value / max) * 100}%` }}>
                        <span className="bar-value">{score.value.toFixed(2)}</span>
                        <span className="bar hatch tone-5" />
                      </span>
                    ) : (
                      <span className="bar-col bar-ghost bar-blank">
                        <span className="bar-value">{score.kind === "hidden" ? "ซ่อน" : "—"}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div aria-hidden="true" className="chart-x" style={{ gridTemplateColumns: columns }}>
              {shown.map(({ round }) => (
                <div className={round.id === selected.round.id ? "is-selected" : undefined} key={round.id}>
                  <strong>{round.name}</strong>
                  <span>{round.respondentGroup}</span>
                </div>
              ))}
            </div>
          </ChartScroller>
        </div>

        <div
          aria-labelledby={`${id}-tab-${selected.round.id}`}
          className="round-detail"
          id={`${id}-panel`}
          role="tabpanel"
          tabIndex={0}
        >
          <h3 className="round-detail-title">คะแนนรายข้อ {selected.round.name}</h3>
          <p className="muted small">
            {selected.round.respondentGroup} · ผู้ตอบ {selected.round.responseCount} คน · ข้อมูลขาดหาย{" "}
            {selected.round.missingRequiredAnswers} รายการ
            {selected.round.openAt && ` · เปิด ${formatThaiDate(selected.round.openAt)}`}
          </p>
          {selected.score.kind === "hidden" ? (
            <p className="round-detail-note">
              ผู้ตอบไม่ถึง {minimumRespondents} คน จึงซ่อนคะแนนรายข้อของรอบนี้
            </p>
          ) : (
            <ol className="round-questions">
              {ratingQuestions(selected.round).map((question, index) => {
                const levels = knownLevels(question) ?? defaultLevels;
                return (
                  <li key={question.id}>
                    <span className="round-question-no">ข้อ {index + 1}</span>
                    <span className="round-question-text">{question.text}</span>
                    {question.averageScore === null ? (
                      <span className="muted small">ยังไม่มีคำตอบ</span>
                    ) : (
                      <span className="round-question-score">
                        <ScoreMeter max={levels} value={question.averageScore} />
                        <strong>{question.averageScore.toFixed(2)}</strong>
                        <span className="muted">จาก {levels}</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>

      <section aria-label={`สรุปผู้ตอบ ${selected.round.name}`} className="card card-metrics">
        <div className="metric">
          <p className="muted small">ผู้ตอบ {selected.round.name}</p>
          <p className="stat-number">{selected.round.responseCount} คน</p>
          {previous && <Delta unit="คน" value={selected.round.responseCount - previous.responseCount} />}
        </div>
        <div className="metric">
          <p className="muted small">อัตราการตอบ</p>
          <p className="stat-number">{responseRate === null ? "ไม่ทราบ" : `${responseRate}%`}</p>
          {previous && responseRate !== null && previous.responseRate !== null && (
            <Delta unit="จุด" value={responseRate - previous.responseRate} />
          )}
        </div>
        <div className="metric">
          <p className="muted small">คำตอบข้อความ</p>
          <p className="stat-number">{selected.round.textAnswerCount ?? "ซ่อน"}</p>
          <p className="muted small">{selected.round.respondentGroup}</p>
        </div>
      </section>
    </>
  );
}
