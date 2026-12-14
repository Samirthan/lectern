"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { API_BASE } from "./api";
import { LANGUAGES } from "./languages";
import { record } from "./progress";
import { useStored } from "./store";

type Workspace = {
  file: File | null;
  chooseFile: (f: File | null) => void;
  language: string;
  setLanguage: (v: string) => void;
  level: string;
  setLevel: (v: string) => void;
  summary: string;
  summaryLoading: boolean;
  summaryError: string;
  summarize: () => Promise<boolean>;
  loadSample: () => Promise<string>; // "" on success, otherwise an error message
};

const Ctx = createContext<Workspace | null>(null);
const LEVELS = ["simple", "standard", "advanced"];

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [file, setFile] = useState<File | null>(null);
  const [savedLanguage, setLanguage] = useStored<string>("lectern-language", "English");
  const [savedLevel, setLevel] = useStored<string>("lectern-level", "standard");
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");

  const language = LANGUAGES.includes(savedLanguage) ? savedLanguage : "English";
  const level = LEVELS.includes(savedLevel) ? savedLevel : "standard";

  const chooseFile = useCallback((f: File | null) => {
    setFile(f);
    setSummary("");
    setSummaryError("");
  }, []);

  const summarize = useCallback(async () => {
    if (!file) return false;
    setSummaryLoading(true);
    setSummaryError("");
    setSummary("");
    const body = new FormData();
    body.append("file", file);
    body.append("language", language);
    body.append("level", level);
    try {
      const res = await fetch(`${API_BASE}/api/summarize`, { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setSummary(json.summary);
      record("summary");
      return true;
    } catch (err) {
      setSummaryError(
        err instanceof TypeError
          ? "Cannot reach the backend. Is it running on port 4000?"
          : err instanceof Error ? err.message : "Something went wrong.",
      );
      return false;
    } finally {
      setSummaryLoading(false);
    }
  }, [file, language, level]);

  // One click to try Lectern without a PDF of your own.
  const loadSample = useCallback(async () => {
    try {
      const res = await fetch("/sample-lecture.pdf");
      if (!res.ok) throw new Error("missing");
      const blob = await res.blob();
      chooseFile(new File([blob], "sample-lecture.pdf", { type: "application/pdf" }));
      return "";
    } catch {
      return "Could not load the sample lecture.";
    }
  }, [chooseFile]);

  const value = useMemo(
    () => ({ file, chooseFile, language, setLanguage, level, setLevel, summary, summaryLoading, summaryError, summarize, loadSample }),
    [file, chooseFile, language, setLanguage, level, setLevel, summary, summaryLoading, summaryError, summarize, loadSample],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspace(): Workspace {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return v;
}
