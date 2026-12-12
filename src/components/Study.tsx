"use client";

import { useState } from "react";
import { CheckCircle2, Layers, ListChecks, Loader2, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { API_BASE } from "@/lib/api";
import { record, recordQuiz } from "@/lib/progress";

type Question = { question: string; options: string[]; answer: number; explanation: string };
type Card = { front: string; back: string };
type StudyData = { questions: Question[]; cards: Card[] };

const BOX_KEY = "lectern-boxes";
const MAX_BOX = 5;

function loadBoxes(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(BOX_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function saveBoxes(b: Record<string, number>) {
  try { localStorage.setItem(BOX_KEY, JSON.stringify(b)); } catch { /* storage unavailable */ }
}
// Cards in lower boxes (harder) come first, like a Leitner spaced-repetition system.
function byDifficulty(cards: Card[], boxes: Record<string, number>) {
  return [...cards].sort((a, b) => (boxes[a.front] ?? 1) - (boxes[b.front] ?? 1));
}

export default function Study({ file, language, level }: { file: File | null; language: string; level: string }) {
  const [data, setData] = useState<StudyData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"quiz" | "cards">("quiz");

  // quiz state
  const [picked, setPicked] = useState<Record<number, number>>({});

  // flashcard state
  const [boxes, setBoxes] = useState<Record<string, number>>(() => loadBoxes());
  const [deck, setDeck] = useState<Card[]>([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  async function generate() {
    if (!file) return;
    setLoading(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    body.append("language", language);
    body.append("level", level);
    try {
      const res = await fetch(`${API_BASE}/api/study`, { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      const fresh = loadBoxes();
      setData(json);
      setPicked({});
      setBoxes(fresh);
      setDeck(byDifficulty(json.cards, fresh));
      setIdx(0);
      setFlipped(false);
    } catch (err) {
      setError(err instanceof TypeError ? "Cannot reach the backend. Is it running on port 4000?" : err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function rate(good: boolean) {
    const card = deck[idx];
    if (!card) return;
    const current = boxes[card.front] ?? 1;
    const next = { ...boxes, [card.front]: good ? Math.min(MAX_BOX, current + 1) : 1 };
    setBoxes(next);
    saveBoxes(next);
    record("cards");
    setIdx(idx + 1);
    setFlipped(false);
  }

  function restartDeck() {
    if (!data) return;
    setDeck(byDifficulty(data.cards, boxes));
    setIdx(0);
    setFlipped(false);
  }

  const answered = data ? Object.keys(picked).length : 0;
  const correct = data ? data.questions.filter((q, i) => picked[i] === q.answer).length : 0;
  const mastered = data ? data.cards.filter((c) => (boxes[c.front] ?? 1) >= 4).length : 0;

  return (
    <div aria-label="Quiz and flashcards">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={generate} disabled={!file || loading}>
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {data ? "Make new set" : "Create quiz and flashcards"}
        </button>
        {!file && <span className="muted text-sm">Add a PDF with the lecture bar above first.</span>}
      </div>

      {error && <p role="alert" className="mb-3" style={{ color: "var(--danger)" }}>{error}</p>}

      {loading && (
        <div className="animate-pulse space-y-3" aria-label="Loading study set">
          <div className="h-5 w-1/2 rounded" style={{ background: "var(--soft)" }} />
          <div className="h-12 w-full rounded" style={{ background: "var(--soft)" }} />
          <div className="h-12 w-full rounded" style={{ background: "var(--soft)" }} />
        </div>
      )}

      {!loading && !data && !error && (
        <div className="py-10 text-center">
          <ListChecks className="mx-auto muted" size={40} aria-hidden />
          <p className="mt-3 font-medium">Test yourself on the lecture</p>
          <p className="muted text-sm">You get a 6-question quiz and 8 flashcards in your chosen language.</p>
        </div>
      )}

      {!loading && data && (
        <>
          <div role="tablist" aria-label="Study mode" className="mb-4 flex gap-2">
            <button role="tab" aria-selected={mode === "quiz"} className="tab" onClick={() => setMode("quiz")}>
              <ListChecks size={18} aria-hidden /> Quiz
            </button>
            <button role="tab" aria-selected={mode === "cards"} className="tab" onClick={() => setMode("cards")}>
              <Layers size={18} aria-hidden /> Flashcards
            </button>
          </div>

          {mode === "quiz" && (
            <div className="space-y-5">
              <div>
                <p className="font-medium" role="status">
                  Score: {correct} / {data.questions.length} ({answered} answered)
                </p>
                <div className="progress mt-1" aria-hidden>
                  <div style={{ width: `${data.questions.length ? (answered / data.questions.length) * 100 : 0}%` }} />
                </div>
              </div>

              {data.questions.map((q, qi) => {
                const chosen = picked[qi];
                const done = chosen !== undefined;
                return (
                  <fieldset key={qi} className="card" style={{ padding: "1rem" }}>
                    <legend className="px-1 font-semibold" dir="auto">{qi + 1}. {q.question}</legend>
                    <div className="mt-2 grid gap-2">
                      {q.options.map((opt, oi) => {
                        const isRight = oi === q.answer;
                        const isWrongPick = done && chosen === oi && !isRight;
                        return (
                          <button
                            key={oi}
                            type="button"
                            dir="auto"
                            className="btn justify-start text-left"
                            disabled={done}
                            aria-pressed={done && chosen === oi}
                            style={done && isRight ? { borderColor: "var(--brand-2)", borderWidth: 2 } : isWrongPick ? { borderColor: "var(--danger)", borderWidth: 2 } : undefined}
                            onClick={() => {
                              const next = { ...picked, [qi]: oi };
                              setPicked(next);
                              if (Object.keys(next).length === data.questions.length) {
                                recordQuiz(data.questions.filter((qq, i) => next[i] === qq.answer).length, data.questions.length);
                              }
                            }}
                          >
                            {done && isRight && <CheckCircle2 size={18} aria-label="Correct answer" />}
                            {isWrongPick && <XCircle size={18} aria-label="Your answer, incorrect" />}
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                    {done && (
                      <p className="mt-3 text-sm" dir="auto" role="status">
                        <strong>{chosen === q.answer ? "Correct. " : "Not quite. "}</strong>{q.explanation}
                      </p>
                    )}
                  </fieldset>
                );
              })}

              {answered > 0 && (
                <button className="btn" onClick={() => setPicked({})}><RotateCcw size={16} /> Retry quiz</button>
              )}
            </div>
          )}

          {mode === "cards" && (
            <div>
              <p className="muted mb-2 text-sm" role="status">
                Mastered {mastered} of {data.cards.length} cards. Cards you miss come back first next time.
              </p>
              <div className="progress mb-4" aria-hidden>
                <div style={{ width: `${data.cards.length ? (mastered / data.cards.length) * 100 : 0}%` }} />
              </div>

              {idx < deck.length ? (
                <>
                  <p className="muted mb-2 text-sm">Card {idx + 1} of {deck.length}</p>
                  <button
                    type="button"
                    className="card w-full text-center"
                    style={{ minHeight: "11rem", cursor: "pointer" }}
                    onClick={() => setFlipped(!flipped)}
                    aria-label={flipped ? "Answer shown. Press to show the question again." : "Question shown. Press to reveal the answer."}
                  >
                    <span className="muted mb-2 block text-xs uppercase tracking-wide">{flipped ? "Answer" : "Question"}</span>
                    <span dir="auto" className="block text-xl font-semibold">{flipped ? deck[idx].back : deck[idx].front}</span>
                  </button>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button className="btn" onClick={() => rate(false)} disabled={!flipped}><XCircle size={16} /> Again</button>
                    <button className="btn btn-primary" onClick={() => rate(true)} disabled={!flipped}><CheckCircle2 size={16} /> Got it</button>
                  </div>
                  {!flipped && <p className="muted mt-2 text-sm">Flip the card to rate yourself.</p>}
                </>
              ) : (
                <div className="py-8 text-center">
                  <CheckCircle2 className="mx-auto" size={40} aria-hidden />
                  <p className="mt-3 font-medium">Round complete!</p>
                  <button className="btn btn-primary mt-3" onClick={restartDeck}><RotateCcw size={16} /> Study again</button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
