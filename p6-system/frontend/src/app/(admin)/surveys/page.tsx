import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SurveyList } from "@/components/surveys/survey-list";
import { PanelFallback } from "@/components/ui/panel";
import { summarizeSurvey } from "@/lib/survey";
import { getApiData } from "@/services/api";
import type { ApiSurvey } from "@/types/api";

export default function SurveysPage() {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback />}>
        <SurveyListContent />
      </Suspense>
    </main>
  );
}

async function SurveyListContent() {
  await connection();
  const surveys = (await getApiData<ApiSurvey[]>("/surveys")).map(summarizeSurvey);

  return (
    <section aria-labelledby="surveys-heading" className="card panel">
      <header className="panel-head">
        <div>
          <h1 id="surveys-heading">แบบสำรวจ</h1>
          <p>สร้างคำถาม ยืนยันรุ่น แล้วนำไปเปิดรอบสำรวจ</p>
        </div>
        <div className="panel-actions">
          <Link className="btn btn-text btn-fill" href="/surveys/new">
            <span aria-hidden="true" className="btn-plus">
              +
            </span>
            <span>สร้างแบบสำรวจ</span>
          </Link>
          </div>
      </header>
      <SurveyList surveys={surveys} />
    </section>
  );
}
