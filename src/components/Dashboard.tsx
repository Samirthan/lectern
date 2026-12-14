"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, BookOpenCheck, Flame, FlaskConical, Layers, ListChecks, MessageCircle, Target, Timer } from "lucide-react";
import UploadCard from "@/components/UploadCard";
import Pomodoro from "@/components/Pomodoro";
import { useProgress } from "@/lib/progress";
import { useHydrated, useStored } from "@/lib/store";
import { useWorkspace } from "@/lib/workspace";

const EMPTY_BOXES: Record<string, number> = {};

const TOOLS = [
  { href: "/app/summary", title: "Summary", desc: "Read a clear summary in your language.", icon: BookOpenCheck },
  { href: "/app/chat", title: "Ask AI", desc: "Ask questions, get answers with page numbers.", icon: MessageCircle },
  { href: "/app/quiz", title: "Quiz and cards", desc: "6 questions and 8 spaced-repetition cards.", icon: ListChecks },
  { href: "/app/lab", title: "Virtual Lab", desc: "Run code tests, build circuits, check Arduino.", icon: FlaskConical },
];

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Flame; label: string; value: string; hint: string }) {
  return (
    <div className="card stat">
      <span className="stat-icon" aria-hidden><Icon size={20} /></span>
      <div>
        <p className="muted text-sm">{label}</p>
        <p className="text-3xl font-extrabold leading-tight">{value}</p>
        <p className="muted text-xs">{hint}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const ready = useHydrated();
  const stats = useProgress();
  const [boxes] = useStored<Record<string, number>>("lectern-boxes", EMPTY_BOXES);
  const { file, chooseFile, language, setLanguage, level, setLevel, summarize, summaryLoading, loadSample } = useWorkspace();
  const [sampleError, setSampleError] = useState("");

  const values = Object.values(boxes).filter((v) => typeof v === "number");
  const mastered = values.filter((v) => v >= 4).length;
  const due = values.length - mastered;
  const maxBar = Math.max(1, ...stats.week.map((w) => w.actions));
  const hour = ready ? new Date().getHours() : 12;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  async function onSummarize() {
    router.push("/app/summary");
    await summarize();
  }

  return (
    <div className="space-y-6">
      <section className="hero-banner card" aria-label="Welcome">
        <p className="text-sm font-semibold uppercase tracking-wide opacity-90">{ready ? greeting : "Welcome"}</p>
        <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
          {!ready ? "Ready to study?" : stats.streak > 0 ? `${stats.streak}-day streak. Keep it going!` : "Start your streak today."}
        </h2>
        <p className="mt-1 max-w-2xl opacity-90">
          {file ? `Your lecture ${file.name} is ready. Pick a tool below.` : "Add a lecture PDF to unlock the summary, chat, quiz and lab."}
        </p>
        {!file && (
          <div className="mt-4">
            <button className="btn" onClick={async () => setSampleError(await loadSample())}>Use the sample lecture</button>
            <span className="ml-3 text-sm opacity-90">A 4-page electronics and programming lecture, so you can try everything now.</span>
            {sampleError && <p role="alert" className="mt-2 text-sm font-semibold">{sampleError}</p>}
          </div>
        )}
      </section>

      <section aria-label="Your progress" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Flame} label="Study streak" value={ready ? `${stats.streak} day${stats.streak === 1 ? "" : "s"}` : "-"} hint={ready ? `${stats.todayActions} action${stats.todayActions === 1 ? "" : "s"} today` : " "} />
        <Stat icon={Timer} label="Focus this week" value={ready ? `${stats.weekFocus} min` : "-"} hint="Completed 25 minute sessions" />
        <Stat icon={Target} label="Quiz average" value={ready && stats.quizAvg !== null ? `${stats.quizAvg}%` : "-"} hint={ready ? `${stats.totals.quiz} quizzes finished` : " "} />
        <Stat icon={Layers} label="Cards mastered" value={ready ? String(mastered) : "-"} hint={ready ? `${due} still to practice` : " "} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card" aria-label="Pick a tool">
            <h2 className="mb-3 text-lg font-semibold">Study tools</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {TOOLS.map((t) => (
                <Link key={t.href} href={t.href} className="tile">
                  <span className="stat-icon" aria-hidden><t.icon size={20} /></span>
                  <span>
                    <span className="block font-semibold">{t.title}</span>
                    <span className="muted block text-sm">{t.desc}</span>
                  </span>
                </Link>
              ))}
            </div>
            {!file && <p className="muted mt-3 text-sm">Tip: the Virtual Lab also has sample tasks that work without a PDF.</p>}
          </section>

          <section className="card" aria-label="Activity this week">
            <h2 className="mb-1 text-lg font-semibold">Activity this week</h2>
            <p className="muted mb-3 text-sm">Summaries, questions, quizzes, cards and labs per day.</p>
            {ready ? (
              <>
                <div className="bars" role="img" aria-label={`Study actions in the last 7 days: ${stats.week.map((w) => `${w.label} ${w.actions}`).join(", ")}`}>
                  {stats.week.map((w) => (
                    <div key={w.date} className="bar-col">
                      <span className="text-xs font-semibold">{w.actions}</span>
                      <div className="bar-track"><div className="bar-fill" style={{ height: `${(w.actions / maxBar) * 100}%` }} /></div>
                      <span className="muted text-xs">{w.label}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-32" aria-hidden />
            )}
          </section>

          <section className="card" aria-label="Badges">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Award size={20} aria-hidden /> Badges</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {stats.badges.map((b) => (
                <li key={b.id} className="badge" data-earned={ready && b.earned}>
                  <span className="font-semibold">{b.label}</span>
                  <span className="muted text-sm">{b.desc}</span>
                  <span className="text-xs font-semibold">{ready && b.earned ? "Earned" : "Locked"}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <UploadCard
            file={file} onFile={chooseFile}
            language={language} onLanguage={setLanguage}
            level={level} onLevel={setLevel}
            onSummarize={onSummarize} loading={summaryLoading}
          />
          <Pomodoro />
        </div>
      </div>
    </div>
  );
}
