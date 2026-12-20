import Link from "next/link";
import { SurveyList } from "@/components/surveys/survey-list";
import { summarizeSurvey } from "@/lib/survey";
import { surveysMock } from "@/mocks/surveys";

// Survey list (Figma frame 02). Uses sample data until the API is connected.
export default function SurveysPage() {
  const surveys = surveysMock.map(summarizeSurvey);

  return (
    <main className="page">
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
    </main>
  );
}
