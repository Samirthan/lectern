"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, Send, User } from "lucide-react";
import { API_BASE } from "@/lib/api";
import { record } from "@/lib/progress";

type Msg = { role: "user" | "model"; text: string };
const SUGGESTIONS = ["Explain the main idea simply", "What are the key terms?", "Give me 3 exam-style questions"];

export default function Chat({ file, language }: { file: File | null; language: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, loading]);

  async function ask(raw: string) {
    const question = raw.trim();
    if (!file || !question || loading) return;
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
      const res = await fetch(`${API_BASE}/api/chat`, { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setMessages((m) => [...m, { role: "model", text: json.answer }]);
      record("chat");
    } catch (err) {
      setError(err instanceof TypeError ? "Cannot reach the backend. Is it running on port 4000?" : err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div aria-label="Lecture chat">
      {!file && <p className="muted">Add a PDF with the lecture bar above to start chatting about it.</p>}

      <div className="mb-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} className="chip" disabled={!file || loading} onClick={() => ask(s)}>{s}</button>
        ))}
      </div>

      <div className="max-h-[50vh] min-h-[200px] space-y-3 overflow-y-auto pr-1" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
            <span className="mt-1 shrink-0" aria-hidden>{m.role === "user" ? <User size={20} /> : <Bot size={20} />}</span>
            <div dir="auto" className={`whitespace-pre-wrap ${m.role === "user" ? "bubble-user" : "bubble-bot"}`}>{m.text}</div>
          </div>
        ))}
        {loading && <p className="muted flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Thinking...</p>}
        <div ref={endRef} />
      </div>

      {error && <p role="alert" className="mt-3" style={{ color: "var(--danger)" }}>{error}</p>}

      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <input
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask in ${language}...`}
          aria-label="Your question"
          maxLength={500}
          disabled={!file || loading}
        />
        <button type="submit" className="btn btn-primary" disabled={!file || loading || !input.trim()} aria-label="Send">
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
