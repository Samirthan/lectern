"use client";

import { useState } from "react";

type Msg = { role: "user" | "model"; text: string };

export default function Chat({ file, language }: { file: File | null; language: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!file || !question) return;
    setLoading(true);
    setError("");
    setInput("");
    const body = new FormData();
    body.append("file", file);
    body.append("language", language);
    body.append("question", question);
    body.append("history", JSON.stringify(messages));
    setMessages((m) => [...m, { role: "user", text: question }]);
    try {
      const res = await fetch("/api/chat", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setMessages((m) => [...m, { role: "model", text: json.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-10 border-t pt-6" aria-label="Lecture chat">
      <h2 className="text-xl font-semibold">Ask about your lecture</h2>
      {!file && <p className="mt-2 text-gray-600">Upload a PDF above to start chatting.</p>}

      <div className="mt-4 space-y-3" aria-live="polite">
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === "user"
                ? "ml-8 rounded bg-gray-100 p-3 whitespace-pre-wrap"
                : "mr-8 rounded border p-3 whitespace-pre-wrap"
            }
          >
            {m.text}
          </div>
        ))}
        {loading && <p className="text-gray-500">Thinking...</p>}
      </div>

      {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}

      <form onSubmit={send} className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask in ${language}...`}
          aria-label="Your question"
          maxLength={500}
          disabled={!file || loading}
          className="flex-1 rounded border p-2"
        />
        <button
          type="submit"
          disabled={!file || loading || !input.trim()}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}
