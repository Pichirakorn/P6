import { Suspense } from "react";
import { RoundForm } from "@/components/rounds/round-form";
import { PanelFallback } from "@/components/ui/panel";
import { surveyVersionOptions } from "@/lib/round";
import { defaultInstructions, respondentGroupNames } from "@/mocks/rounds";

type SearchParams = Promise<{ survey?: string | string[] }>;

// New round (Figma frame 07). "?survey=<id>" (from a survey's detail page) preselects
// that survey's newest usable version. It is URL data, so it is read inside Suspense.
export default function NewRoundPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback backHref="/rounds" backLabel="รายการรอบสำรวจ" />}>
        <RoundFormForSurvey searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RoundFormForSurvey({ searchParams }: { searchParams: SearchParams }) {
  const { survey } = await searchParams;
  const options = surveyVersionOptions();
  // Options list each survey's newest version first, so the first match is the newest.
  const preselected = options.find((option) => option.surveyId === survey) ?? options[0];

  return (
    <RoundForm
      defaults={{ opensOn: "2026-12-12", closesOn: "2026-12-26", instructions: defaultInstructions }}
      groups={respondentGroupNames}
      initialVersion={preselected.value}
      options={options}
    />
  );
}
