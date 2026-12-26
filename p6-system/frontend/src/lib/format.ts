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

const gregorianYear = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  timeZone: "Asia/Bangkok",
});

// Buddhist-era year in Thai time, e.g. "2026-12-31T18:00:00Z" (1 Jan 2027 in Bangkok) -> 2570.
// null when the date is missing or not a date.
export function thaiYear(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return Number(gregorianYear.format(date)) + 543;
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
