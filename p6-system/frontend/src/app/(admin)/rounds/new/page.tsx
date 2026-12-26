import { Suspense } from "react";
import { connection } from "next/server";
import { RoundForm } from "@/components/rounds/round-form";
import { PanelFallback } from "@/components/ui/panel";
import { surveyVersionOptions } from "@/lib/round";
import { defaultInstructions, respondentGroupNames } from "@/mocks/rounds";
import { getApiData } from "@/services/api";
import type { ApiSurvey } from "@/types/api";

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
  await connection();
  const { survey } = await searchParams;
  const surveys = await getApiData<ApiSurvey[]>("/surveys");
  const options = surveyVersionOptions(surveys);
  // Options list each survey's newest version first, so the first match is the newest.
  const preselected = options.find((option) => option.surveyId === survey) ?? options[0];
  return (
    <RoundForm
      defaults={{ opensOn: "", closesOn: "", instructions: defaultInstructions }}
      groups={respondentGroupNames}
      initialVersion={preselected?.value ?? ""}
      options={options}
    />
  );
}
