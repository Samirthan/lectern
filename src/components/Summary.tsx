"use client";

import { useState } from "react";
import { Check, Copy, Download, FileText, Loader2, Sparkles, Square, Volume2 } from "lucide-react";
import { LANG_CODES } from "@/lib/languages";
import { useWorkspace } from "@/lib/workspace";

export default function Summary() {
  const { file, language, summary, summaryLoading, summaryError, summarize } = useWorkspace();
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");

  function toggleSpeak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setNote("Read-aloud is not supported in this browser.");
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
    setNote("");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setNote("Could not copy to the clipboard.");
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
    <div className="card">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={summarize} disabled={!file || summaryLoading}>
          {summaryLoading ? <Loader2 className="animate-spin" size={18} aria-hidden /> : <Sparkles size={18} aria-hidden />}
          {summaryLoading ? "Summarizing..." : summary ? "Summarize again" : `Summarize in ${language}`}
        </button>
        {!file && <span className="muted text-sm">Add a PDF with the lecture bar above first.</span>}
      </div>

      {summaryError && <p role="alert" className="mb-3" style={{ color: "var(--danger)" }}>{summaryError}</p>}
      {note && <p role="status" className="mb-3 text-sm">{note}</p>}

      {summaryLoading && (
        <div className="animate-pulse space-y-3" aria-label="Loading summary">
          <div className="h-6 w-2/3 rounded" style={{ background: "var(--soft)" }} />
          <div className="h-4 w-full rounded" style={{ background: "var(--soft)" }} />
          <div className="h-4 w-5/6 rounded" style={{ background: "var(--soft)" }} />
          <div className="h-4 w-4/6 rounded" style={{ background: "var(--soft)" }} />
        </div>
      )}

      {!summaryLoading && !summary && !summaryError && (
        <div className="py-12 text-center">
          <FileText className="muted mx-auto" size={40} aria-hidden />
          <p className="mt-3 font-medium">Your summary will appear here</p>
          <p className="muted text-sm">Pick a language and reading level in the lecture bar, then press Summarize.</p>
        </div>
      )}

      {summary && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <button className="btn" onClick={toggleSpeak}>
              {speaking ? <Square size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />} {speaking ? "Stop" : "Read aloud"}
            </button>
            <button className="btn" onClick={copy}>
              {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? "Copied" : "Copy"}
            </button>
            <button className="btn" onClick={download}><Download size={16} aria-hidden /> Download</button>
          </div>
          <div dir="auto" lang={LANG_CODES[language]} className="whitespace-pre-wrap text-lg leading-relaxed">{summary}</div>
          <p className="muted mt-4 text-sm">Read-aloud uses your device voices, so some languages may not be available.</p>
        </>
      )}
    </div>
  );
}
