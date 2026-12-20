import Link from "next/link";
import { RoundList } from "@/components/rounds/round-list";
import { summarizeRound } from "@/lib/round";
import { roundsMock } from "@/mocks/rounds";

// Round list (Figma frame 05). Uses sample data until the API is connected.
export default function RoundsPage() {
  const rounds = roundsMock.map(summarizeRound);

  return (
    <main className="page">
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
    </main>
  );
}
