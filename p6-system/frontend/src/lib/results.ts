import { commentsMock } from "@/mocks/issues";
import { roundAnswersMock } from "@/mocks/responses";
import { overviewMock } from "@/mocks/overview";
import { roundsMock } from "@/mocks/rounds";
import { findSurveyVersion } from "@/mocks/surveys";
import type { Round } from "@/types/round";
import type { ChoiceResult, RatingResult, RoundAnswers, RoundResults } from "@/types/results";
import type { SurveyQuestion } from "@/types/survey";
import { answerModeLabels, formatPeriod, surveyVersionLabel } from "./round";
import { answeredCount, isLowAverage, ratingAverage } from "./score";

export function buildRoundResults(
  round: Round,
  questions: SurveyQuestion[],
  answers: RoundAnswers,
  minimumRespondents: number,
  comments: number,
): RoundResults {
  const ratings: RatingResult[] = [];
  const choices: ChoiceResult[] = [];

  for (const question of questions) {
    if (question.type === "rating") {
      const counts = question.levels.map((_, index) => answers.counts[question.id]?.[index] ?? 0);
      const average = ratingAverage(counts);
      ratings.push({
        id: question.id,
        text: question.text,
        levels: question.levels.length,
        counts,
        skipped: round.respondents - answeredCount(counts),
        average,
        isLow: isLowAverage(average, question.levels.length),
      });
    } else if (question.type === "choice") {
      const options = question.options.map((label, index) => ({
        label,
        count: answers.counts[question.id]?.[index] ?? 0,
      }));
      const answered = answeredCount(options.map((option) => option.count));
      choices.push({
        id: question.id,
        text: question.text,
        options,
        answered,
        skipped: round.respondents - answered,
      });
    }
  }

  const firstRating = questions.find((question) => question.type === "rating");

  return {
    roundId: round.id,
    roundName: round.name,
    description: `${surveyVersionLabel(round)}, ตอบแบบ${answerModeLabels[round.mode]}`,
    respondents: round.respondents,
    invited: round.invited,
    period: formatPeriod(round),
    minimumRespondents,
    hidden: round.respondents < minimumRespondents,
    scale: firstRating
      ? {
          levels: firstRating.levels.length,
          lowest: firstRating.levels[0],
          highest: firstRating.levels[firstRating.levels.length - 1],
        }
      : null,
    ratings,
    choices,
    comments,
  };
}

// Results of every round that has answers, in the order of the round list.
export function allRoundResults(): RoundResults[] {
  return roundsMock.flatMap((round) => {
    const answers = roundAnswersMock[round.id];
    const version = findSurveyVersion(round.surveyId, round.surveyVersion);
    if (round.status === "draft" || !answers || !version) return [];
    const comments = commentsMock.filter((comment) => comment.roundId === round.id).length;
    return [buildRoundResults(round, version.questions, answers, overviewMock.minimumGroupSize, comments)];
  });
}
