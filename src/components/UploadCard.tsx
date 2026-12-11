"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Sparkles, UploadCloud } from "lucide-react";
import { LANGUAGES } from "@/lib/languages";

const MAX = 10 * 1024 * 1024;

type Props = {
  file: File | null;
  onFile: (f: File | null) => void;
  language: string;
  onLanguage: (v: string) => void;
  level: string;
  onLevel: (v: string) => void;
  onSummarize: () => void;
  loading: boolean;
};

export default function UploadCard(p: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [msg, setMsg] = useState("");

  function accept(f: File | undefined) {
    if (!f) return;
    if (f.type !== "application/pdf") { setMsg("Please choose a PDF file."); return; }
    if (f.size > MAX) { setMsg("That PDF is over 10 MB."); return; }
    setMsg("");
    p.onFile(f);
  }

  return (
    <section className="card space-y-4" aria-label="Upload lecture">
      <h2 className="text-lg font-semibold">1. Add your lecture</h2>

      <div
        className="dropzone"
        data-active={drag}
        role="button"
        tabIndex={0}
        aria-label="Choose a lecture PDF"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); accept(e.dataTransfer.files?.[0]); }}
      >
        {p.file ? (
          <div className="flex items-center justify-center gap-2">
            <FileText aria-hidden /> <span className="break-all font-medium">{p.file.name}</span>
          </div>
        ) : (
          <>
            <UploadCloud className="mx-auto" size={32} aria-hidden />
            <p className="mt-2 font-medium">Drop a PDF here or click to browse</p>
            <p className="muted text-sm">Up to 10 MB</p>
          </>
        )}
        <input ref={inputRef} type="file" accept="application/pdf" className="sr-only" tabIndex={-1}
          onChange={(e) => accept(e.target.files?.[0])} />
      </div>
      {msg && <p role="alert" style={{ color: "var(--danger)" }}>{msg}</p>}

      <div>
        <label htmlFor="lang" className="mb-1 block font-medium">Language</label>
        <select id="lang" className="input" value={p.language} onChange={(e) => p.onLanguage(e.target.value)}>
          {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>

      <div>
        <span className="mb-1 block font-medium" id="lvl">Reading level</span>
        <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="lvl">
          {["simple", "standard", "advanced"].map((l) => (
            <button key={l} type="button" className="btn capitalize" aria-pressed={p.level === l} onClick={() => p.onLevel(l)}>{l}</button>
          ))}
        </div>
      </div>

      <button className="btn btn-primary w-full" disabled={!p.file || p.loading} onClick={p.onSummarize}>
        {p.loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
        {p.loading ? "Summarizing..." : "Summarize"}
      </button>
    </section>
  );
}
