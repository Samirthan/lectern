"use client";

import { useState } from "react";
import { CalendarPlus, Download, ExternalLink } from "lucide-react";
import { buildIcs, downloadText, googleCalendarUrl, planReviews, type Session } from "@/lib/calendar";

const HOURS = [7, 8, 12, 16, 18, 19, 20, 21];
const label = (h: number) => `${String(h).padStart(2, "0")}:00`;

export default function ReviewReminders({ defaultTopic }: { defaultTopic: string }) {
  const [topic, setTopic] = useState("");
  const [hour, setHour] = useState(18);
  const [plan, setPlan] = useState<Session[]>([]);
  const [stamp, setStamp] = useState("");

  const shownTopic = topic || defaultTopic;

  function make() {
    const now = new Date();
    setPlan(planReviews(shownTopic, now, hour));
    setStamp(String(now.getTime()));
  }

  function download() {
    downloadText("lectern-review-plan.ics", buildIcs(plan, new Date(), stamp), "text/calendar;charset=utf-8");
  }

  return (
    <section className="card" aria-labelledby="remind-h">
      <h2 id="remind-h" className="flex items-center gap-2 text-lg font-semibold"><CalendarPlus size={20} aria-hidden /> Plan your reviews</h2>
      <p className="muted mt-1 text-sm">
        Memory fades fast, so review after 1, 3, 7 and 14 days. Add short reminders to Google Calendar, Apple Calendar or Outlook.
      </p>

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="remind-topic" className="mb-1 block text-sm font-medium">What are you studying?</label>
          <input id="remind-topic" className="input" value={topic} maxLength={80} placeholder={defaultTopic || "My lecture"} onChange={(e) => setTopic(e.target.value)} />
        </div>
        <div>
          <label htmlFor="remind-hour" className="mb-1 block text-sm font-medium">Time of day</label>
          <select id="remind-hour" className="input" value={hour} onChange={(e) => setHour(Number(e.target.value))}>
            {HOURS.map((h) => <option key={h} value={h}>{label(h)}</option>)}
          </select>
        </div>
        <button className="btn btn-primary" onClick={make}><CalendarPlus size={16} aria-hidden /> Plan my reviews</button>
      </div>

      {plan.length > 0 && (
        <div className="mt-4" aria-live="polite">
          <ol className="space-y-2">
            {plan.map((s, i) => (
              <li key={i} className="bubble-bot flex flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="block font-semibold">Review {i + 1}</span>
                  <span className="muted text-sm">
                    {s.start.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })} at {s.start.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })} (20 minutes)
                  </span>
                </span>
                <a className="btn" href={googleCalendarUrl(s)} target="_blank" rel="noopener noreferrer">
                  Add to Google Calendar <ExternalLink size={14} aria-hidden />
                </a>
              </li>
            ))}
          </ol>
          <button className="btn mt-3" onClick={download}><Download size={16} aria-hidden /> Download all as .ics (any calendar app)</button>
        </div>
      )}
    </section>
  );
}
