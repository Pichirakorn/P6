import Image from "next/image";
import Link from "next/link";
import { Card, CardHead } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { formatThaiDate, percent } from "@/lib/format";
import type {
  Activity,
  CommentCategory,
  Delivery,
  PendingTask,
  RespondentGroup,
  SurveyRound,
  TrackedIssue,
} from "@/types/overview";
import { CopyLinkButton } from "@/components/ui/copy-link-button";

// รอบที่เปิดอยู่: the open round, quick actions and respondents per group.
export function OpenRoundCard({
  round,
  respondentLink,
  groups,
}: {
  round: SurveyRound;
  respondentLink: string;
  groups: RespondentGroup[];
}) {
  return (
    <Card className="card-round" label="รอบที่เปิดอยู่">
      <CardHead
        action={{ label: "สร้างรอบ", href: "/rounds/new", icon: "plus-sm" }}
        subtitle="ส่งลิงก์ให้ผู้ตอบ"
        title="รอบที่เปิดอยู่"
      />

      <div className="live hatch tone-5">
        <p className="small">{round.group}</p>
        <p className="live-title">{round.label}</p>
        <p className="live-count">
          <strong>{round.respondents}</strong>
          <span>จาก {round.invited} คน</span>
        </p>
        <p className="small">ปิดรับ {formatThaiDate(round.closesOn)}</p>
      </div>

      <div className="round-actions">
        <CopyLinkButton path={respondentLink} />
        {/* The respondent page does not exist yet, so this one is not a link. */}
        <span aria-disabled="true" className="round-action" title="ยังไม่มีหน้าผู้ตอบ">
          <span className="round-action-icon">
            <Icon name="eye" />
          </span>
          <span>หน้าผู้ตอบ</span>
        </span>
        <Link className="round-action" href={`/responses?round=${round.id}`}>
          <span className="round-action-icon">
            <Icon name="results" />
          </span>
          <span>ดูผล</span>
        </Link>
        <Link className="round-action" href={`/rounds/${round.id}`}>
          <span className="round-action-icon">
            <Icon name="rounds" />
          </span>
          <span>จัดการรอบ</span>
        </Link>
      </div>

      <h3 className="groups-title">กลุ่มผู้ตอบ รอบล่าสุด</h3>
      <ul className="groups">
        {groups.map((group) => (
          <li className="group" key={group.name}>
            <span aria-hidden="true" className={`group-avatar hatch tone-${group.tone}`}>
              {group.initial}
            </span>
            <span className="group-name">{group.name}</span>
            <span className="group-count">
              {group.respondents === null ? "ยังไม่มี" : `${group.respondents} คน`}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// เป้าจำนวนผู้ตอบ: respondents against invitations, with the minimum group size marked.
export function TargetCard({ round, minimumGroupSize }: { round: SurveyRound; minimumGroupSize: number }) {
  const filled = Math.min(100, percent(round.respondents, round.invited));
  const mark = Math.min(100, (minimumGroupSize / round.invited) * 100);

  return (
    <Card className="card-target" label="เป้าจำนวนผู้ตอบ">
      <CardHead subtitle="เทียบกับจำนวนผู้ได้รับเชิญ" title="เป้าจำนวนผู้ตอบ" />
      <div
        aria-label={`ตอบแล้ว ${round.respondents} จาก ${round.invited} คน`}
        aria-valuemax={round.invited}
        aria-valuemin={0}
        aria-valuenow={round.respondents}
        className="meter"
        role="meter"
      >
        <div className="meter-fill hatch tone-5" style={{ width: `${filled}%` }} />
        <span className="meter-mark" style={{ left: `${mark}%` }} />
      </div>
      <p className="target-row">
        <span>
          <strong>{round.respondents}</strong> คน
        </span>
        <span className="muted">เป้า {round.invited} คน</span>
      </p>
      <p className="muted small target-note">
        ขีดตั้งคือ {minimumGroupSize} คน จำนวนขั้นต่ำที่ระบบแสดงผลของกลุ่มได้
      </p>
    </Card>
  );
}

// งานที่รออยู่: to-do list plus one tile per waiting item, stacked by type.
export function PendingCard({ tasks }: { tasks: PendingTask[] }) {
  return (
    <Card className="card-pending" id="pending" label="งานที่รออยู่">
      <h2 className="pending-title">งานที่รออยู่</h2>
      <div className="pending-body">
        <ul className="pending-list">
          {tasks.map((task) => (
            <li key={task.id}>
              <Link href={task.href}>
                <i className={`swatch hatch tone-${task.tone}`} />
                <span>{task.label}</span>
                <strong>{task.count}</strong>
              </Link>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="waffle">
          {tasks.map((task) => (
            <div className="waffle-col" key={task.id}>
              {Array.from({ length: task.count }, (_, index) => (
                <span className={`waffle-tile hatch tone-${task.tone}`} key={index} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ความเห็นแยกตามหมวด: share of comments per category.
export function CommentsCard({ categories }: { categories: CommentCategory[] }) {
  const total = categories.reduce((sum, category) => sum + category.count, 0);

  return (
    <Card className="card-comments" label="ความเห็นแยกตามหมวด">
      <CardHead subtitle="ทุกรอบสำรวจ" title="ความเห็นแยกตามหมวด" />
      <p className="comments-total">
        <span className="big-number">{total}</span>
        <span className="muted">ความเห็น</span>
      </p>
      <div aria-hidden="true" className="segments">
        {categories.map((category) => (
          <span
            className={`segment hatch tone-${category.tone}`}
            key={category.name}
            style={{ flexGrow: category.count }}
          />
        ))}
      </div>
      <ul className="category-list">
        {categories.map((category) => (
          <li key={category.name}>
            <i className={`swatch hatch tone-${category.tone}`} />
            <span>{category.name}</span>
            <strong>{category.count}</strong>
            <span className="muted">{percent(category.count, total)}%</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// อัตราการตอบ: response rate gauge of the open round.
export function RateCard({ round, pilotMinimum }: { round: SurveyRound; pilotMinimum: number }) {
  const passed = round.respondents >= pilotMinimum;

  return (
    <Card className="card-rate" label="อัตราการตอบ">
      <CardHead subtitle={round.label} title="อัตราการตอบ" />
      <div className="gauge">
        {/* The gauge picture comes from Figma and is drawn at 60%. */}
        <Image alt="" height={111} src="/icons/gauge.svg" width={221} />
        <div className="gauge-text">
          <strong>{percent(round.respondents, round.invited)}%</strong>
          <span>
            {round.respondents} จาก {round.invited} คน
          </span>
        </div>
      </div>
      <p className="muted small rate-note">
        {passed ? "ผ่านเกณฑ์นำร่อง" : "ยังไม่ถึงเกณฑ์นำร่อง"} อย่างน้อย {pilotMinimum} คำตอบต่อรอบ
      </p>
    </Card>
  );
}

// ติดตามประเด็น: how far each issue has moved, from draft to a CI code.
export function IssuesCard({ issues }: { issues: TrackedIssue[] }) {
  return (
    <Card className="card-issues" label="ติดตามประเด็น">
      <CardHead
        action={{ label: "ดูทั้งหมด", href: "/issues" }}
        subtitle="จากร่างจนได้รหัส CI"
        title="ติดตามประเด็น"
      />
      <ul className="row-list">
        {issues.map((issue) => (
          <li className="row" key={issue.title}>
            <span className="tile">{issue.system}</span>
            <div className="row-text">
              <p className="row-title">{issue.title}</p>
              <div className="meter-sm">
                <div className="meter-sm-fill hatch tone-5" style={{ width: `${issue.progress}%` }} />
              </div>
              <p className="muted small">
                {issue.status}
                {issue.ciCode && `, ${issue.ciCode}`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ส่งไประบบหลัก: deliveries to P1/P2 and the latest activity.
export function DeliveriesCard({ deliveries, activities }: { deliveries: Delivery[]; activities: Activity[] }) {
  return (
    <Card className="card-sends" label="ส่งไประบบหลัก">
      <CardHead action={{ label: "ส่งต่อ", href: "/issues/send" }} subtitle="ล่าสุดอยู่บน" title="ส่งไประบบหลัก" />
      <ul className="row-list">
        {deliveries.map((delivery) => (
          <li className="row row-status" key={delivery.title}>
            <span className="tile tile-dark">{delivery.system}</span>
            <div className="row-text">
              <p className="row-title">{delivery.title}</p>
              <p className="muted small">{formatThaiDate(delivery.sentOn)}</p>
            </div>
            <strong className={delivery.succeeded ? "status-good" : "status-low"}>
              {delivery.succeeded ? "สำเร็จ" : "ไม่สำเร็จ"}
            </strong>
          </li>
        ))}
      </ul>

      <h3 className="activity-title">กิจกรรมล่าสุด</h3>
      <ul className="row-list">
        {activities.map((activity) => (
          <li className="row" key={activity.action}>
            <span className="tile">
              <Icon name="user-sm" />
            </span>
            <div className="row-text">
              <p className="row-title">{activity.action}</p>
              <p className="muted small">
                {activity.actor}, <span className="nowrap">{formatThaiDate(activity.on)}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
