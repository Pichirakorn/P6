import { SurveyEditor } from "@/components/surveys/survey-editor";
import { createQuestion } from "@/lib/survey";

// New survey (Figma frame 04, empty). Starts with one rating question.
export default function NewSurveyPage() {
  return (
    <main className="page">
      <SurveyEditor
        initial={{ title: "", description: "", questions: [createQuestion("rating", "new-q1")] }}
        versionNumber={1}
      />
    </main>
  );
}
