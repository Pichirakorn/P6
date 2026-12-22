import { notFound } from "next/navigation";
import { ImportPanel } from "@/components/import/import-panel";
import { importSamplesMock, importTargetRoundId } from "@/mocks/import-files";
import { findRound } from "@/mocks/rounds";
import { findSurveyVersion } from "@/mocks/surveys";

// Import answers from a file (Figma frame 08). The prototype imports sample files into one closed round.
export default function ImportPage() {
  const round = findRound(importTargetRoundId);
  const version = round && findSurveyVersion(round.surveyId, round.surveyVersion);
  if (!round || !version) notFound();

  return (
    <main className="page">
      <ImportPanel
        files={importSamplesMock}
        mode={round.mode}
        questions={version.questions}
        respondents={round.respondents}
        roundName={round.name}
      />
    </main>
  );
}
