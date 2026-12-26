import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SurveyEditor } from "@/components/surveys/survey-editor";
import { PanelFallback } from "@/components/ui/panel";
import { getApiDataOrNull } from "@/services/api";
import type { ApiSurvey } from "@/types/api";

type Params = Promise<{ id: string }>;

// Edit a survey (Figma frame 04). The id is read inside Suspense, as on the detail page.
export default function EditSurveyPage({ params }: { params: Params }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback backHref="/surveys" backLabel="รายการแบบสำรวจ" />}>
        <SurveyEditorById params={params} />
      </Suspense>
    </main>
  );
}

// A draft is edited in place. A confirmed or locked version cannot change,
// so editing starts a new draft version copied from it.
async function SurveyEditorById({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  const survey = await getApiDataOrNull<ApiSurvey>(`/surveys/${id}`);
  if (!survey) notFound();

  const latest = survey.versions[0];
  const isDraft = latest.status === "draft";

  return (
    <SurveyEditor
      copiedFrom={isDraft ? undefined : latest.number}
      initial={{ title: survey.title, description: survey.description, questions: latest.questions }}
      surveyId={survey.id}
      versionNumber={isDraft ? latest.number : latest.number + 1}
    />
  );
}
