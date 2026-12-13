"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bot, Loader2, Mic, MicOff, Send, Square, User, Volume2 } from "lucide-react";
import { API_BASE } from "@/lib/api";
import { LANG_CODES } from "@/lib/languages";
import { record } from "@/lib/progress";
import { explainSpeechError, getRecognitionCtor, type Recognition } from "@/lib/speech";

type Msg = { role: "user" | "model"; text: string };
const SUGGESTIONS = ["Explain the main idea simply", "What are the key terms?", "Give me 3 exam-style questions"];

export default function Chat({ file, language }: { file: File | null; language: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<Recognition | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const canListen = useSyncExternalStore(() => () => {}, () => getRecognitionCtor() !== null, () => false);

  function toggleListen() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = LANG_CODES[language] ?? "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setInput(text.slice(0, 500));
    };
    rec.onerror = (e) => {
      const msg = explainSpeechError(e.error, language);
      if (msg) setError(msg);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setError("");
    setInput("");
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Voice input could not start. Try again.");
    }
  }

  function toggleSpeak(i: number, text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Read-aloud is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    if (speakingIdx === i) {
      setSpeakingIdx(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG_CODES[language] ?? "en-US";
    u.onend = () => setSpeakingIdx(null);
    u.onerror = () => setSpeakingIdx(null);
    window.speechSynthesis.speak(u);
    setSpeakingIdx(i);
  }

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
            <div className="min-w-0">
              <div dir="auto" className={`whitespace-pre-wrap ${m.role === "user" ? "bubble-user" : "bubble-bot"}`}>{m.text}</div>
              {m.role === "model" && (
                <button className="chip mt-1" onClick={() => toggleSpeak(i, m.text)} aria-label={speakingIdx === i ? "Stop reading" : "Listen to this answer"}>
                  {speakingIdx === i ? <Square size={14} aria-hidden /> : <Volume2 size={14} aria-hidden />} {speakingIdx === i ? "Stop" : "Listen"}
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && <p className="muted flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Thinking...</p>}
        <div ref={endRef} />
      </div>

      {error && <p role="alert" className="mt-3" style={{ color: "var(--danger)" }}>{error}</p>}

      {listening && <p role="status" className="mt-3 text-sm font-semibold">Listening in {language}... speak your question, then press Send.</p>}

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
        {canListen && (
          <button type="button" className="btn" onClick={toggleListen} disabled={!file || loading} aria-pressed={listening}
            aria-label={listening ? "Stop listening" : `Ask by voice in ${language}`}>
            {listening ? <MicOff size={18} aria-hidden /> : <Mic size={18} aria-hidden />}
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={!file || loading || !input.trim()} aria-label="Send">
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
