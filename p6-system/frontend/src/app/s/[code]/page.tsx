import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { RespondentForm } from "@/components/respond/respondent-form";
import { getApiDataOrNull } from "@/services/api";
import type { PublicSurveyRound } from "@/types/api";

export const metadata: Metadata = { title: "แบบสำรวจเพื่อพัฒนาหลักสูตร" };

type Params = Promise<{ code: string }>;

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
  await connection();
  const { code } = await params;
  const round = await getApiDataOrNull<PublicSurveyRound>(
    `/survey-rounds/public/${encodeURIComponent(code)}`,
  );
  if (!round) notFound();

  return (
    <RespondentForm
      key={round.id}
      questions={round.questions}
      round={round}
      surveyTitle={round.surveyTitle}
      token={round.token}
    />
  );
}
