"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
import { record } from "@/lib/progress";

const LENGTHS = { focus: 25 * 60, break: 5 * 60 } as const;
type Mode = keyof typeof LENGTHS;

export default function Pomodoro() {
  const [mode, setMode] = useState<Mode>("focus");
  const [left, setLeft] = useState<number>(LENGTHS.focus);
  const [running, setRunning] = useState(false);
  const active = running && left > 0;

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [active]);

  // A finished focus session counts toward your focus minutes and streak.
  useEffect(() => {
    if (left === 0 && mode === "focus") record("focus", 25);
  }, [left, mode]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const pct = 100 - (left / LENGTHS[mode]) * 100;
  const done = left === 0;

  function switchTo(next: Mode) {
    setMode(next);
    setLeft(LENGTHS[next]);
    setRunning(false);
  }

  return (
    <section className="card" aria-label="Focus timer">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Timer size={20} aria-hidden /> Focus timer
      </h2>
      <p className="muted text-sm">{mode === "focus" ? "25 minutes of focus" : "5 minute break"}</p>
      <p className="my-3 text-4xl font-bold tabular-nums" role="timer">{mm}:{ss}</p>
      <div className="progress" aria-hidden><div style={{ width: `${pct}%` }} /></div>
      {done && <p className="mt-2 font-medium" role="status">{mode === "focus" ? "Great focus! Take a break." : "Break over. Ready to study?"}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => setRunning(!active)} disabled={done}>
          {active ? <Pause size={16} /> : <Play size={16} />} {active ? "Pause" : "Start"}
        </button>
        <button className="btn" onClick={() => switchTo(mode)} aria-label="Reset timer"><RotateCcw size={16} /></button>
        <button className="btn" onClick={() => switchTo(mode === "focus" ? "break" : "focus")}>
          {mode === "focus" ? "Break" : "Focus"}
        </button>
      </div>
    </section>
  );
}
