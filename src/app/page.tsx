"use client";

import { useState } from "react";
import { LANGUAGES } from "@/lib/languages";
import Chat from "@/components/Chat";
import Chat from "@/components/Chat";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("English");
  const [level, setLevel] = useState("standard");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError("");
    setSummary("");
    const body = new FormData();
    body.append("file", file);
    body.append("language", language);
    body.append("level", level);
    try {
      const res = await fetch("/api/summarize", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setSummary(json.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-3xl font-bold">Lectern</h1>
      <p className="mt-1 text-gray-600">
        Upload a lecture PDF and get a summary in your language.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block">
          <span className="font-medium">Lecture PDF</span>
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full"
          />
        </label>

        <label className="block">
          <span className="font-medium">Language</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="mt-1 block w-full rounded border p-2"
          >
            {LANGUAGES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="font-medium">Reading level</span>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="mt-1 block w-full rounded border p-2"
          >
            <option value="simple">Simple</option>
            <option value="standard">Standard</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={!file || loading}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Summarizing..." : "Summarize"}
        </button>
      </form>

      {error && <p role="alert" className="mt-4 text-red-600">{error}</p>}
      {summary && (
        <section className="mt-6 whitespace-pre-wrap rounded border p-4 leading-relaxed">
          {summary}
        </section>
      )}
      <Chat file={file} language={language} />
      <Chat file={file} language={language} />
    </main>
  );
}


