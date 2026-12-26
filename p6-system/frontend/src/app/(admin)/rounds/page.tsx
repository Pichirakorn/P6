import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { RoundList } from "@/components/rounds/round-list";
import { PanelFallback } from "@/components/ui/panel";
import { summarizeRound } from "@/lib/round";
import { getApiData } from "@/services/api";
import type { ApiRound } from "@/types/api";

export default function RoundsPage() {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback />}>
        <RoundListContent />
      </Suspense>
    </main>
  );
}

async function RoundListContent() {
  await connection();
  const rounds = (await getApiData<ApiRound[]>("/survey-rounds")).map(summarizeRound);

  return (
    <section aria-labelledby="rounds-heading" className="card panel">
      <header className="panel-head">
        <div>
          <h1 id="rounds-heading">รอบสำรวจ</h1>
          <p>หนึ่งรอบใช้แบบสำรวจหนึ่งรุ่นกับผู้ตอบหนึ่งกลุ่ม</p>
        </div>
        <div className="panel-actions">
          <Link className="btn btn-text btn-fill" href="/rounds/new">
            สร้างรอบสำรวจ
          </Link>
        </div>
      </header>
      <RoundList rounds={rounds} />
    </section>
  );
}
