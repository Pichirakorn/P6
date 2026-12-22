import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RespondentForm } from "@/components/respond/respondent-form";
import { respondentCode } from "@/lib/round";
import { roundsMock } from "@/mocks/rounds";
import { findSurvey, findSurveyVersion } from "@/mocks/surveys";

export const metadata: Metadata = { title: "แบบสำรวจเพื่อพัฒนาหลักสูตร" };

type Params = Promise<{ code: string }>;

// One page per round link ("/s/r3"), prepared ahead of time.
export function generateStaticParams() {
  return roundsMock.map((round) => ({ code: respondentCode(round) }));
}

// Respondent page (Figma 17, 17b), outside the admin shell: no sign-in, no menus.
export default function RespondentPage({ params }: { params: Params }) {
  return (
    <main className="public-page respond">
      <Suspense fallback={<div aria-busy="true" className="respond-card" />}>
        <Respondent params={params} />
      </Suspense>
    </main>
  );
}

async function Respondent({ params }: { params: Params }) {
  const { code } = await params;
  const round = roundsMock.find((item) => respondentCode(item) === code);
  const survey = round && findSurvey(round.surveyId);
  const version = round && findSurveyVersion(round.surveyId, round.surveyVersion);
  if (!round || !survey || !version) notFound();

  return <RespondentForm key={round.id} questions={version.questions} round={round} surveyTitle={survey.title} />;
}
