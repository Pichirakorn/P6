import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SurveyEditor } from "@/components/surveys/survey-editor";
import { PanelFallback } from "@/components/ui/panel";
import { findSurvey, surveysMock } from "@/mocks/surveys";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return surveysMock.map((survey) => ({ id: survey.id }));
}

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
  const { id } = await params;
  const survey = findSurvey(id);
  if (!survey) notFound();

  const latest = survey.versions[0];
  const isDraft = latest.status === "draft";

  return (
    <SurveyEditor
      copiedFrom={isDraft ? undefined : latest.number}
      initial={{ title: survey.title, description: survey.description, questions: latest.questions }}
      versionNumber={isDraft ? latest.number : latest.number + 1}
    />
  );
}
