"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { OpenRoundCard, RateCard, TargetCard } from "@/components/dashboard/overview-cards";
import { Icon } from "@/components/ui/icon";
import type { Round } from "@/types/round";

// The round chosen for the three round cards. They sit apart in the bento grid, so the choice is
// shared through context and the page keeps its reading order.
interface RoundChoice {
  choices: Round[];
  round: Round | null;
  select: (id: string) => void;
}

const RoundChoiceContext = createContext<RoundChoice>({ choices: [], round: null, select: () => {} });

// Newest = highest id, the same rule /analytics/dashboard uses for its current round,
// so the cards start on the round the page header describes.
function newestFirst(a: Round, b: Round): number {
  return Number(b.id) - Number(a.id) || b.id.localeCompare(a.id);
}

// Every open round, newest first. With no open round, only the latest round.
function roundChoices(rounds: Round[]): Round[] {
  const sorted = [...rounds].sort(newestFirst);
  const open = sorted.filter((round) => round.status === "open");
  return open.length > 0 ? open : sorted.slice(0, 1);
}

function optionLabel(round: Round): string {
  return `${round.surveyTitle ?? round.name} · ${round.group} (${round.name})`;
}

export function RoundChoiceProvider({ rounds, children }: { rounds: Round[]; children: ReactNode }) {
  const choices = roundChoices(rounds);
  const [roundId, setRoundId] = useState(choices[0]?.id ?? null);
  const round = choices.find((item) => item.id === roundId) ?? choices[0] ?? null;

  return <RoundChoiceContext value={{ choices, round, select: setRoundId }}>{children}</RoundChoiceContext>;
}

export function ChosenOpenRoundCard() {
  const { choices, round, select } = useContext(RoundChoiceContext);

  return (
    <OpenRoundCard
      groups={
        round
          ? [{
              name: round.group,
              initial: Array.from(round.group)[0] ?? "?",
              tone: 5,
              respondents: round.respondents,
            }]
          : []
      }
      picker={
        round && choices.length > 1 ? (
          <div className="select round-picker">
            <select
              aria-label={`เลือกรอบที่เปิดอยู่ (${choices.length} รอบ)`}
              onChange={(event) => select(event.target.value)}
              value={round.id}
            >
              {choices.map((item) => (
                <option key={item.id} value={item.id}>{optionLabel(item)}</option>
              ))}
            </select>
            <Icon name="chevron" />
          </div>
        ) : null
      }
      respondentLink={round?.link || null}
      round={round}
    />
  );
}

export function ChosenTargetCard({ minimumGroupSize }: { minimumGroupSize: number }) {
  const { round } = useContext(RoundChoiceContext);
  return <TargetCard minimumGroupSize={minimumGroupSize} round={round} />;
}

export function ChosenRateCard({ pilotMinimum }: { pilotMinimum: number }) {
  const { round } = useContext(RoundChoiceContext);
  return <RateCard pilotMinimum={pilotMinimum} round={round} />;
}
