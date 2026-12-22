import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SurveyDetail } from "@/components/surveys/survey-detail";
import { PanelFallback } from "@/components/ui/panel";
import { findSurvey, surveysMock } from "@/mocks/surveys";

type Params = Promise<{ id: string }>;

// Prerender one page per sample survey.
export function generateStaticParams() {
  return surveysMock.map((survey) => ({ id: survey.id }));
}

// Survey detail (Figma frame 03). The id comes from the URL, so it is read inside
// Suspense: the rest of the page can then be prefetched once and shared by every link.
export default function SurveyPage({ params }: { params: Params }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback backHref="/surveys" backLabel="รายการแบบสำรวจ" />}>
        <SurveyDetailById params={params} />
      </Suspense>
    </main>
  );
}

async function SurveyDetailById({ params }: { params: Params }) {
  const { id } = await params;
  const survey = findSurvey(id);
  if (!survey) notFound();

  return <SurveyDetail survey={survey} />;
}
