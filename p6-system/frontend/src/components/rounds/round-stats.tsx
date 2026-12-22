import { percent } from "@/lib/format";

interface RoundStatsProps {
  respondents: number;
  invited: number | null;
  period: string;
}

// Numbers row of a round, shared by the round detail (Figma 06) and the results page (09).
// Without the number invited there is no response rate.
export function RoundStats({ respondents, invited, period }: RoundStatsProps) {
  const stats = [
    { label: "ผู้ตอบ (n)", value: `${respondents} คน` },
    { label: "ผู้ได้รับเชิญ", value: invited ? `${invited} คน` : "ไม่ระบุ" },
    { label: "อัตราการตอบ", value: invited ? `${percent(respondents, invited)}%` : "ไม่คำนวณ" },
    { label: "ช่วงเวลา", value: period },
  ];

  return (
    <dl className="round-stats">
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
