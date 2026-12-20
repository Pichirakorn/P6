import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RoundDetail } from "@/components/rounds/round-detail";
import { PanelFallback } from "@/components/ui/panel";
import { formatPeriod, surveyVersionLabel } from "@/lib/round";
import { findRound, roundsMock } from "@/mocks/rounds";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return roundsMock.map((round) => ({ id: round.id }));
}

// Round detail (Figma frame 06). The id is read inside Suspense, as on the survey pages.
export default function RoundPage({ params }: { params: Params }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback backHref="/rounds" backLabel="รายการรอบสำรวจ" />}>
        <RoundDetailById params={params} />
      </Suspense>
    </main>
  );
}

async function RoundDetailById({ params }: { params: Params }) {
  const { id } = await params;
  const round = findRound(id);
  if (!round) notFound();

  return <RoundDetail period={formatPeriod(round)} round={round} surveyLabel={surveyVersionLabel(round)} />;
}
