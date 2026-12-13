// Spaced review reminders: day 1, 3, 7 and 14 after the first study session.
export const REVIEW_OFFSETS_DAYS = [1, 3, 7, 14];

export type Session = { title: string; start: Date; end: Date; details: string };

export function planReviews(topic: string, from: Date, hour: number, minutes = 20): Session[] {
  const clean = topic.trim().slice(0, 80) || "my lecture";
  return REVIEW_OFFSETS_DAYS.map((days, i) => {
    const start = new Date(from);
    start.setDate(start.getDate() + days);
    start.setHours(hour, 0, 0, 0);
    const end = new Date(start.getTime() + minutes * 60_000);
    return {
      title: `Lectern review ${i + 1}/${REVIEW_OFFSETS_DAYS.length}: ${clean}`,
      start,
      end,
      details: `Review the flashcards and quiz for "${clean}" in Lectern. Short, spaced sessions help you remember more.`,
    };
  });
}

const pad = (n: number) => String(n).padStart(2, "0");

// 20261213T123000Z
export function utcStamp(d: Date): string {
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

// Lines longer than 75 bytes are folded with CRLF + space, as the iCalendar standard requires.
function fold(line: string): string {
  const bytes = new TextEncoder();
  if (bytes.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (bytes.encode(cur + ch).length > (parts.length === 0 ? 75 : 74)) {
      parts.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

export function buildIcs(sessions: Session[], now: Date, uidSeed: string): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lectern//Study reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  sessions.forEach((s, i) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:lectern-${uidSeed}-${i}@lectern.local`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART:${utcStamp(s.start)}`,
      `DTEND:${utcStamp(s.end)}`,
      `SUMMARY:${escapeText(s.title)}`,
      `DESCRIPTION:${escapeText(s.details)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(s.title)}`,
      "TRIGGER:-PT10M",
      "END:VALARM",
      "END:VEVENT",
    );
  });
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(s: Session): string {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: s.title,
    dates: `${utcStamp(s.start)}/${utcStamp(s.end)}`,
    details: s.details,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function downloadText(filename: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
