"use client";

import { useMemo } from "react";
import { readRaw, useHydrated, useStored, writeRaw } from "./store";

export type Kind = "summary" | "chat" | "quiz" | "cards" | "lab" | "focus";
type Day = Partial<Record<Kind, number>>;
type QuizRun = { d: string; score: number; total: number };
export type ProgressData = { days: Record<string, Day>; quizzes: QuizRun[] };

export const PROGRESS_KEY = "lectern-progress";
const EMPTY: ProgressData = { days: {}, quizzes: [] };

export function dayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function load(): ProgressData {
  try {
    const p = JSON.parse(readRaw(PROGRESS_KEY) || "{}");
    const days = p && typeof p.days === "object" && p.days ? p.days : {};
    const quizzes = Array.isArray(p?.quizzes) ? p.quizzes : [];
    return { days, quizzes };
  } catch {
    return { days: {}, quizzes: [] };
  }
}

function save(data: ProgressData) {
  // keep only the most recent 60 days so storage stays small
  const keys = Object.keys(data.days).sort().slice(-60);
  const days: Record<string, Day> = {};
  for (const k of keys) days[k] = data.days[k];
  writeRaw(PROGRESS_KEY, JSON.stringify({ days, quizzes: data.quizzes.slice(-20) }));
}

// Count one study action (or n minutes of focus) for today.
export function record(kind: Kind, n = 1) {
  const data = load();
  const k = dayKey();
  const day = data.days[k] ?? {};
  day[kind] = (day[kind] ?? 0) + n;
  data.days[k] = day;
  save(data);
}

export function recordQuiz(score: number, total: number) {
  const data = load();
  data.quizzes.push({ d: dayKey(), score, total });
  save(data);
  record("quiz");
}

export type Badge = { id: string; label: string; desc: string; earned: boolean };
export type Stats = {
  streak: number;
  todayActions: number;
  week: { date: string; label: string; actions: number; focus: number }[];
  weekFocus: number;
  totals: Record<Kind, number>;
  quizAvg: number | null;
  badges: Badge[];
};

const ACTION_KINDS: Kind[] = ["summary", "chat", "quiz", "cards", "lab"];
const actionsOf = (d: Day | undefined) => ACTION_KINDS.reduce((a, k) => a + (d?.[k] ?? 0), 0);
const activeOf = (d: Day | undefined) => actionsOf(d) + (d?.focus ?? 0) > 0;

export function computeStats(data: ProgressData, today: Date): Stats {
  // streak: consecutive active days ending today (or yesterday if today has nothing yet)
  let streak = 0;
  const cursor = new Date(today);
  if (!activeOf(data.days[dayKey(cursor)])) cursor.setDate(cursor.getDate() - 1);
  while (activeOf(data.days[dayKey(cursor)])) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    week.push({
      date: k,
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      actions: actionsOf(data.days[k]),
      focus: data.days[k]?.focus ?? 0,
    });
  }

  const totals = { summary: 0, chat: 0, quiz: 0, cards: 0, lab: 0, focus: 0 } as Record<Kind, number>;
  for (const day of Object.values(data.days)) {
    for (const k of Object.keys(totals) as Kind[]) totals[k] += day[k] ?? 0;
  }

  const runs = data.quizzes.filter((q) => q.total > 0);
  const quizAvg = runs.length
    ? Math.round((runs.reduce((a, q) => a + q.score / q.total, 0) / runs.length) * 100)
    : null;
  const best = runs.reduce((a, q) => Math.max(a, q.score / q.total), 0);

  const badges: Badge[] = [
    { id: "first", label: "First summary", desc: "Summarize a lecture", earned: totals.summary >= 1 },
    { id: "curious", label: "Curious mind", desc: "Ask 5 questions", earned: totals.chat >= 5 },
    { id: "quiz", label: "Quiz taker", desc: "Finish a quiz", earned: totals.quiz >= 1 },
    { id: "sharp", label: "Sharp", desc: "Score 80% or more", earned: best >= 0.8 },
    { id: "cards", label: "Card collector", desc: "Review 20 flashcards", earned: totals.cards >= 20 },
    { id: "lab", label: "Lab hero", desc: "Pass a lab", earned: totals.lab >= 1 },
    { id: "focus", label: "Deep focus", desc: "Finish a 25 minute session", earned: totals.focus >= 25 },
    { id: "streak3", label: "3-day streak", desc: "Study 3 days in a row", earned: streak >= 3 },
  ];

  return {
    streak,
    todayActions: actionsOf(data.days[dayKey(today)]),
    week,
    weekFocus: week.reduce((a, w) => a + w.focus, 0),
    totals,
    quizAvg,
    badges,
  };
}

export function useProgress(): Stats {
  const [data] = useStored<ProgressData>(PROGRESS_KEY, EMPTY);
  const ready = useHydrated();
  // The real date is only read in the browser; pages are pre-built without knowing "today".
  return useMemo(() => computeStats(data, ready ? new Date() : new Date(0)), [data, ready]);
}
