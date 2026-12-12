"use client";

import { useState } from "react";
import { Check, Copy, Download, FileText, FlaskConical, GraduationCap, ListChecks, MessageCircle, ShieldCheck, Square, Volume2 } from "lucide-react";
import { LANG_CODES } from "@/lib/languages";
import { API_BASE } from "@/lib/api";
import AccessibilityBar from "@/components/AccessibilityBar";
import UploadCard from "@/components/UploadCard";
import Pomodoro from "@/components/Pomodoro";
import Chat from "@/components/Chat";
import Study from "@/components/Study";
import Lab from "@/components/Lab";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("English");
  const [level, setLevel] = useState("standard");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"summary" | "chat" | "study" | "lab">("summary");
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  async function onSummarize() {
    if (!file) return;
    setLoading(true);
    setError("");
    setSummary("");
    setTab("summary");
    const body = new FormData();
    body.append("file", file);
    body.append("language", language);
    body.append("level", level);
    try {
      const res = await fetch(`${API_BASE}/api/summarize`, { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setSummary(json.summary);
    } catch (err) {
      setError(err instanceof TypeError ? "Cannot reach the backend. Is it running on port 4000?" : err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function toggleSpeak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Read-aloud is not supported in this browser.");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(summary);
    u.lang = LANG_CODES[language] ?? "en-US";
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Could not copy to the clipboard.");
    }
  }

  function download() {
    const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lectern-summary.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-3">
          <span className="btn-primary grid h-11 w-11 place-items-center rounded-xl" aria-hidden>
            <GraduationCap />
          </span>
          <span className="text-2xl font-bold">Lectern</span>
        </div>
        <AccessibilityBar />
      </header>

      <section className="py-6">
        <h1 className="gradient-text text-3xl font-extrabold sm:text-5xl">Learn any lecture in your own language.</h1>
        <p className="muted mt-3 max-w-2xl text-lg">
          Upload your slides, get a clear summary, ask questions, and study at your own pace.
        </p>
      </section>

      <main className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <aside className="space-y-6">
          <UploadCard
            file={file} onFile={setFile}
            language={language} onLanguage={setLanguage}
            level={level} onLevel={setLevel}
            onSummarize={onSummarize} loading={loading}
          />
          <Pomodoro />
        </aside>

        <section className="card">
          <div role="tablist" aria-label="Lectern tools" className="mb-4 flex flex-wrap gap-2">
            <button role="tab" id="tab-summary" aria-selected={tab === "summary"} aria-controls="panel-summary" className="tab" onClick={() => setTab("summary")}>
              <FileText size={18} aria-hidden /> Summary
            </button>
            <button role="tab" id="tab-chat" aria-selected={tab === "chat"} aria-controls="panel-chat" className="tab" onClick={() => setTab("chat")}>
              <MessageCircle size={18} aria-hidden /> Ask AI
            </button>
            <button role="tab" id="tab-study" aria-selected={tab === "study"} aria-controls="panel-study" className="tab" onClick={() => setTab("study")}>
              <ListChecks size={18} aria-hidden /> Quiz
            </button>
            <button role="tab" id="tab-lab" aria-selected={tab === "lab"} aria-controls="panel-lab" className="tab" onClick={() => setTab("lab")}>
              <FlaskConical size={18} aria-hidden /> Lab
            </button>
          </div>

          <div role="tabpanel" id="panel-summary" aria-labelledby="tab-summary" hidden={tab !== "summary"}>
            {error && <p role="alert" className="mb-3" style={{ color: "var(--danger)" }}>{error}</p>}

            {loading && (
              <div className="animate-pulse space-y-3" aria-label="Loading summary">
                <div className="h-6 w-2/3 rounded" style={{ background: "var(--soft)" }} />
                <div className="h-4 w-full rounded" style={{ background: "var(--soft)" }} />
                <div className="h-4 w-5/6 rounded" style={{ background: "var(--soft)" }} />
                <div className="h-4 w-4/6 rounded" style={{ background: "var(--soft)" }} />
              </div>
            )}

            {!loading && !summary && !error && (
              <div className="py-12 text-center">
                <FileText className="mx-auto muted" size={40} aria-hidden />
                <p className="mt-3 font-medium">Your summary will appear here</p>
                <p className="muted text-sm">Add a PDF, choose a language, then press Summarize.</p>
              </div>
            )}

            {summary && (
              <>
                <div className="mb-4 flex flex-wrap gap-2">
                  <button className="btn" onClick={toggleSpeak}>
                    {speaking ? <Square size={16} /> : <Volume2 size={16} />} {speaking ? "Stop" : "Read aloud"}
                  </button>
                  <button className="btn" onClick={copy}>
                    {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy"}
                  </button>
                  <button className="btn" onClick={download}><Download size={16} /> Download</button>
                </div>
                <div dir="auto" lang={LANG_CODES[language]} className="whitespace-pre-wrap text-lg leading-relaxed">{summary}</div>
                <p className="muted mt-4 text-sm">Read-aloud uses your device voices, so some languages may not be available.</p>
              </>
            )}
          </div>

          <div role="tabpanel" id="panel-chat" aria-labelledby="tab-chat" hidden={tab !== "chat"}>
            <Chat file={file} language={language} />
          </div>

          <div role="tabpanel" id="panel-study" aria-labelledby="tab-study" hidden={tab !== "study"}>
            <Study file={file} language={language} level={level} />
          </div>

          <div role="tabpanel" id="panel-lab" aria-labelledby="tab-lab" hidden={tab !== "lab"}>
            <Lab file={file} language={language} />
          </div>
        </section>
      </main>

      <footer className="muted mt-10 flex items-center gap-2 text-sm">
        <ShieldCheck size={16} aria-hidden /> Lectern does not store your files. Your PDF text is processed by Google Gemini.
        Built for Ryze Hacks 2026.
      </footer>
    </div>
  );
}
