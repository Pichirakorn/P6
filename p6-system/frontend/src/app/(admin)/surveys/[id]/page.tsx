import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SurveyDetail } from "@/components/surveys/survey-detail";
import { PanelFallback } from "@/components/ui/panel";
import { getApiDataOrNull } from "@/services/api";
import type { ApiSurvey } from "@/types/api";

type Params = Promise<{ id: string }>;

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
  await connection();
  const { id } = await params;
  const survey = await getApiDataOrNull<ApiSurvey>(`/surveys/${id}`);
  if (!survey) notFound();

  return <SurveyDetail survey={survey} />;
}
