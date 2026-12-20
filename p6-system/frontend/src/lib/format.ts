// Thai short date with Buddhist-era year, e.g. "2026-12-20" -> "20 ธ.ค. 2569".
const thaiDate = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});

export function formatThaiDate(isoDate: string): string {
  return thaiDate.format(new Date(isoDate));
}

export function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

const thaiTime = new Intl.DateTimeFormat("th-TH", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Bangkok",
});

// "2026-12-12T20:55:00+07:00" -> "12 ธ.ค. 2569 20:55"
export function formatThaiDateTime(isoDateTime: string): string {
  return `${formatThaiDate(isoDateTime)} ${thaiTime.format(new Date(isoDateTime))}`;
}
