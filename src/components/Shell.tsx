"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import {
  FileText, FlaskConical, GraduationCap, Home, LayoutDashboard, ListChecks, MessageCircle, Paperclip, ShieldCheck,
} from "lucide-react";
import AccessibilityBar from "@/components/AccessibilityBar";
import Summary from "@/components/Summary";
import Chat from "@/components/Chat";
import Study from "@/components/Study";
import Lab from "@/components/Lab";
import ReviewReminders from "@/components/ReviewReminders";
import { LANGUAGES } from "@/lib/languages";
import { useWorkspace } from "@/lib/workspace";

const NAV = [
  { href: "/app", title: "Dashboard", sub: "Your progress and streak", icon: LayoutDashboard },
  { href: "/app/summary", title: "Summary", sub: "A clear summary in your language", icon: FileText },
  { href: "/app/chat", title: "Ask AI", sub: "Questions answered from your lecture", icon: MessageCircle },
  { href: "/app/quiz", title: "Quiz and flashcards", sub: "Test yourself and remember more", icon: ListChecks },
  { href: "/app/lab", title: "Virtual Lab", sub: "Code, circuits and Arduino", icon: FlaskConical },
];

function LectureBar() {
  const { file, chooseFile, language, setLanguage, level, setLevel, loadSample } = useWorkspace();
  const inputRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  function accept(f: File | undefined) {
    if (!f) return;
    if (f.type !== "application/pdf") { setMsg("Please choose a PDF file."); return; }
    if (f.size > 10 * 1024 * 1024) { setMsg("That PDF is over 10 MB."); return; }
    setMsg("");
    chooseFile(f);
  }

  return (
    <div className="card flex flex-wrap items-end gap-3" style={{ padding: "0.9rem 1rem" }} role="group" aria-label="Current lecture">
      <div className="min-w-[12rem] flex-1">
        <span className="muted mb-1 block text-xs font-semibold uppercase tracking-wide">Lecture</span>
        <button className="btn w-full justify-start" onClick={() => inputRef.current?.click()} aria-label={file ? `Lecture ${file.name}. Press to change.` : "Choose a lecture PDF"}>
          <Paperclip size={16} aria-hidden />
          <span className="truncate">{file ? file.name : "Choose a PDF (up to 10 MB)"}</span>
        </button>
        <input ref={inputRef} type="file" accept="application/pdf" className="sr-only" tabIndex={-1} onChange={(e) => accept(e.target.files?.[0])} />
      </div>
      {!file && (
        <button className="btn" onClick={async () => setMsg(await loadSample())}>
          <FileText size={16} aria-hidden /> Use the sample lecture
        </button>
      )}
      <div>
        <label htmlFor="bar-lang" className="muted mb-1 block text-xs font-semibold uppercase tracking-wide">Language</label>
        <select id="bar-lang" className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
          {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="bar-level" className="muted mb-1 block text-xs font-semibold uppercase tracking-wide">Level</label>
        <select id="bar-level" className="input capitalize" value={level} onChange={(e) => setLevel(e.target.value)}>
          {["simple", "standard", "advanced"].map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      {msg && <p role="alert" className="w-full text-sm" style={{ color: "var(--danger)" }}>{msg}</p>}
    </div>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname().replace(/\/$/, "") || "/app";
  const { file, language } = useWorkspace();
  const current = NAV.find((n) => n.href === path) ?? NAV[0];

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-16 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="min-w-0 lg:sticky lg:top-4 lg:self-start">
        <div className="flex items-center justify-between gap-3 py-4 lg:block">
          <Link href="/" className="flex items-center gap-3" aria-label="Lectern home">
            <span className="btn-primary grid h-10 w-10 place-items-center rounded-xl" aria-hidden><GraduationCap size={22} /></span>
            <span className="text-2xl font-bold">Lectern</span>
          </Link>
          <div className="lg:mt-4"><AccessibilityBar /></div>
        </div>

        <nav aria-label="Main" className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="nav-link" aria-current={path === n.href ? "page" : undefined}>
              <n.icon size={18} aria-hidden /> <span>{n.title}</span>
            </Link>
          ))}
          <Link href="/" className="nav-link lg:mt-3"><Home size={18} aria-hidden /> <span>Home page</span></Link>
        </nav>

        <p className="muted mt-4 hidden items-start gap-2 text-xs lg:flex">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden />
          Your PDF is never stored. Its text is processed by Google Gemini.
        </p>
      </aside>

      <div className="min-w-0 space-y-5">
        <header className="pt-4">
          <h1 className="gradient-text text-3xl font-extrabold">{current.title}</h1>
          <p className="muted">{current.sub}{file ? ` · ${file.name} · ${language}` : ""}</p>
        </header>
        <LectureBar />

        <main id="main" className="space-y-5">
          <div hidden={path !== "/app"}>{children}</div>
          <div hidden={path !== "/app/summary"}><Summary /></div>
          <div hidden={path !== "/app/chat"}><div className="card"><Chat file={file} language={language} /></div></div>
          <div hidden={path !== "/app/quiz"} className="space-y-5"><div className="card"><StudyPanel /></div><RemindersPanel /></div>
          <div hidden={path !== "/app/lab"}><div className="card"><LabPanel /></div></div>
        </main>
      </div>
    </div>
  );
}

function StudyPanel() {
  const { file, language, level } = useWorkspace();
  return <Study file={file} language={language} level={level} />;
}
function RemindersPanel() {
  const { file } = useWorkspace();
  return <ReviewReminders defaultTopic={file ? file.name.replace(/\.pdf$/i, "") : ""} />;
}
function LabPanel() {
  const { file, language } = useWorkspace();
  return <Lab file={file} language={language} />;
}
