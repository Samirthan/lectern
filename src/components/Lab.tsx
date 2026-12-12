"use client";

import { useState } from "react";
import {
  AlertTriangle, CheckCircle2, CircuitBoard, Code2, Cpu, ExternalLink, HelpCircle,
  Lightbulb, Loader2, Play, RotateCcw, Sparkles, XCircle,
} from "lucide-react";
import { API_BASE } from "@/lib/api";
import { LANG_CODES } from "@/lib/languages";
import { record } from "@/lib/progress";
import { runTests, type RunOutcome, type TestCase } from "@/lib/runTests";

type CodeTask = { title: string; instructions: string; functionName: string; starter: string; tests: TestCase[] };
type HwTask = { title: string; goal: string; steps: string[]; expected: string };
type Review = { verdict: "looks_correct" | "needs_work" | "unclear"; feedback: string; nextSteps: string[] };
type Kind = "code" | "circuit" | "arduino";

const SAMPLE_CODE: CodeTask = {
  title: "Sample: sum of even numbers",
  instructions: "Write sumEvens(nums) that returns the sum of all even numbers in the array. An empty array returns 0.",
  functionName: "sumEvens",
  starter: "function sumEvens(nums) {\n  // TODO: add up only the even numbers\n  return 0;\n}\n",
  tests: [
    { args: [[1, 2, 3, 4]], expected: 6 },
    { args: [[]], expected: 0 },
    { args: [[7, 9]], expected: 0 },
    { args: [[2, 2, 2]], expected: 6 },
  ],
};
const SAMPLE_CIRCUIT: HwTask = {
  title: "Sample: light an LED safely",
  goal: "Build a circuit with a 5 V source, a resistor and an LED in series, so the LED lights without burning out.",
  steps: [
    "Place a voltage source and set it to 5 V.",
    "Add a resistor of about 220 ohms in series.",
    "Add an LED after the resistor, facing the right way.",
    "Connect the LED back to ground and press Run.",
  ],
  expected: "The LED glows and the current is about 10 to 15 mA.",
};
const SAMPLE_ARDUINO: HwTask = {
  title: "Sample: blink an LED",
  goal: "Make an LED on pin 13 blink once per second using an Arduino Uno.",
  steps: [
    "Open a new Arduino Uno project in Wokwi.",
    "Add an LED and a 220 ohm resistor on pin 13.",
    "Write code that sets pin 13 as OUTPUT.",
    "Turn the LED on for 500 ms, then off for 500 ms, in loop().",
  ],
  expected: "The LED turns on and off every half second.",
};

const CIRCUIT_URL = "https://falstad.com/circuit/circuitjs.html?running=true";
const WOKWI_NEW = "https://wokwi.com/projects/new/arduino-uno";
const WOKWI_URL = /^https:\/\/wokwi\.com\/projects\/\d+/;

// Names for the first token of each line in a CircuitJS "Export as Text" dump.
const PART_NAMES: Record<string, string> = {
  r: "Resistor", c: "Capacitor", l: "Inductor", d: "Diode", "162": "LED", v: "Voltage source",
  R: "Rail source", s: "Switch", t: "Transistor", a: "Op-amp", g: "Ground", w: "Wire",
};
function detectParts(text: string): [string, number][] {
  const counts: Record<string, number> = {};
  for (const line of text.split(/\r?\n/)) {
    const name = PART_NAMES[line.trim().split(/\s+/)[0]];
    if (name) counts[name] = (counts[name] ?? 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function errorText(err: unknown) {
  if (err instanceof TypeError) return "Cannot reach the backend. Is it running on port 4000?";
  return err instanceof Error ? err.message : "Something went wrong.";
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
  return json as T;
}

async function generate<T>(file: File, language: string, kind: Kind): Promise<T> {
  const body = new FormData();
  body.append("file", file);
  body.append("language", language);
  body.append("kind", kind);
  const res = await fetch(`${API_BASE}/api/lab/generate`, { method: "POST", body });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
  return json.task as T;
}

/* ---------------------------------- Code lab ---------------------------------- */

function CodeLab({ file, language }: { file: File | null; language: string }) {
  const [task, setTask] = useState<CodeTask | null>(null);
  const [code, setCode] = useState("");
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState<"" | "gen" | "run" | "hint">("");
  const [error, setError] = useState("");

  function start(t: CodeTask) {
    setTask(t);
    setCode(t.starter);
    setOutcome(null);
    setHint("");
    setError("");
  }

  async function onGenerate() {
    if (!file) return;
    setBusy("gen");
    setError("");
    try {
      start(await generate<CodeTask>(file, language, "code"));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy("");
    }
  }

  async function onRun() {
    if (!task) return;
    setBusy("run");
    setHint("");
    const out = await runTests(code, task.functionName, task.tests);
    setOutcome(out);
    if (!out.error && out.results.length > 0 && out.results.every((r) => r.pass)) record("lab");
    setBusy("");
  }

  async function onHint() {
    if (!task || !outcome) return;
    setBusy("hint");
    setError("");
    try {
      const out = await postJson<{ hint: string }>("/api/lab/hint", {
        language, instructions: task.instructions, code, results: outcome.results, error: outcome.error ?? "",
      });
      setHint(out.hint);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy("");
    }
  }

  const passed = outcome ? outcome.results.filter((r) => r.pass).length : 0;
  const total = outcome?.results.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={onGenerate} disabled={!file || busy !== ""}>
          {busy === "gen" ? <Loader2 className="animate-spin" size={16} aria-hidden /> : <Sparkles size={16} aria-hidden />}
          Make a coding task from my lecture
        </button>
        <button className="btn" onClick={() => start(SAMPLE_CODE)} disabled={busy !== ""}>Try a sample task</button>
      </div>
      {!file && <p className="muted text-sm">Add a PDF to generate a task from it, or try the sample.</p>}
      {error && <p role="alert" style={{ color: "var(--danger)" }}>{error}</p>}

      {task && (
        <>
          <div>
            <h3 className="text-xl font-bold" dir="auto" lang={LANG_CODES[language]}>{task.title}</h3>
            <p className="mt-1 whitespace-pre-wrap" dir="auto" lang={LANG_CODES[language]}>{task.instructions}</p>
          </div>

          <div>
            <label htmlFor="lab-code" className="mb-1 block font-medium">Your code (JavaScript)</label>
            <textarea
              id="lab-code" className="input font-mono text-sm" rows={12} spellCheck={false}
              value={code} onChange={(e) => setCode(e.target.value)} dir="ltr"
              style={{ tabSize: 2, whiteSpace: "pre" }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={onRun} disabled={busy !== ""}>
              {busy === "run" ? <Loader2 className="animate-spin" size={16} aria-hidden /> : <Play size={16} aria-hidden />}
              Run tests
            </button>
            <button className="btn" onClick={() => { setCode(task.starter); setOutcome(null); setHint(""); }} disabled={busy !== ""}>
              <RotateCcw size={16} aria-hidden /> Reset code
            </button>
            <button className="btn" onClick={onHint} disabled={!outcome || (!outcome.error && passed === total) || busy !== ""}>
              {busy === "hint" ? <Loader2 className="animate-spin" size={16} aria-hidden /> : <Lightbulb size={16} aria-hidden />}
              Ask AI for a hint
            </button>
          </div>
          {!outcome && <p className="muted text-sm">Run the tests first. The hint button turns on when something fails.</p>}

          {outcome && (
            <div aria-live="polite">
              {outcome.error ? (
                <p role="alert" style={{ color: "var(--danger)" }}>{outcome.error}</p>
              ) : (
                <>
                  <p className="font-semibold">
                    {passed === total ? "All tests passed. Great work!" : `${passed} of ${total} tests passed.`}
                  </p>
                  <div className="progress my-2" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={passed} aria-label="Tests passed">
                    <div style={{ width: `${total ? (passed / total) * 100 : 0}%` }} />
                  </div>
                  <ul className="space-y-2">
                    {outcome.results.map((r, i) => (
                      <li key={i} className="bubble-bot flex gap-2">
                        {r.pass ? <CheckCircle2 size={20} aria-hidden style={{ color: "var(--success, #16a34a)" }} /> : <XCircle size={20} aria-hidden style={{ color: "var(--danger)" }} />}
                        <div className="min-w-0 text-sm" dir="ltr">
                          <p className="font-semibold">Test {i + 1}: {r.pass ? "passed" : "failed"}</p>
                          <p className="break-words font-mono">input {r.args}</p>
                          <p className="break-words font-mono">expected {r.expected}{r.pass ? "" : `, got ${r.got}`}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          {hint && (
            <div className="bubble-bot" aria-live="polite">
              <p className="mb-1 flex items-center gap-2 font-semibold"><Lightbulb size={18} aria-hidden /> Hint</p>
              <p className="whitespace-pre-wrap" dir="auto" lang={LANG_CODES[language]}>{hint}</p>
            </div>
          )}
          <p className="muted text-sm">
            Tests run privately in your browser, with no network access and a 3 second time limit. Only a hint request sends your code to the AI.
          </p>
        </>
      )}
    </div>
  );
}

/* ------------------------- Circuit and Arduino labs ------------------------- */

function HwLab({ kind, file, language }: { kind: "circuit" | "arduino"; file: File | null; language: string }) {
  const sample = kind === "circuit" ? SAMPLE_CIRCUIT : SAMPLE_ARDUINO;
  const [task, setTask] = useState<HwTask | null>(null);
  const [work, setWork] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [busy, setBusy] = useState<"" | "gen" | "review">("");
  const [error, setError] = useState("");
  const [wokwi, setWokwi] = useState("");
  const [wokwiEmbed, setWokwiEmbed] = useState("");

  function start(t: HwTask) {
    setTask(t);
    setReview(null);
    setError("");
  }

  async function onGenerate() {
    if (!file) return;
    setBusy("gen");
    setError("");
    try {
      start(await generate<HwTask>(file, language, kind));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy("");
    }
  }

  async function onReview() {
    if (!task) return;
    setBusy("review");
    setError("");
    setReview(null);
    try {
      const r = await postJson<Review>("/api/lab/review", { kind, language, goal: task.goal, work });
      setReview(r);
      if (r.verdict === "looks_correct") record("lab");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy("");
    }
  }

  function embedWokwi() {
    const m = wokwi.trim().match(WOKWI_URL);
    if (!m) {
      setError("Paste a Wokwi project link like https://wokwi.com/projects/123456789");
      return;
    }
    setError("");
    setWokwiEmbed(m[0]);
  }

  const parts = kind === "circuit" ? detectParts(work) : [];
  const verdictIcon =
    review?.verdict === "looks_correct" ? <CheckCircle2 size={20} aria-hidden /> :
    review?.verdict === "needs_work" ? <AlertTriangle size={20} aria-hidden /> : <HelpCircle size={20} aria-hidden />;
  const verdictText =
    review?.verdict === "looks_correct" ? "Looks correct" :
    review?.verdict === "needs_work" ? "Needs work" : "Not enough to decide";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={onGenerate} disabled={!file || busy !== ""}>
          {busy === "gen" ? <Loader2 className="animate-spin" size={16} aria-hidden /> : <Sparkles size={16} aria-hidden />}
          Make a {kind === "circuit" ? "circuit" : "Arduino"} task from my lecture
        </button>
        <button className="btn" onClick={() => start(sample)} disabled={busy !== ""}>Try a sample task</button>
      </div>
      {!file && <p className="muted text-sm">Add a PDF to generate a task from it, or try the sample.</p>}
      {error && <p role="alert" style={{ color: "var(--danger)" }}>{error}</p>}

      {task && (
        <>
          <div>
            <h3 className="text-xl font-bold" dir="auto" lang={LANG_CODES[language]}>{task.title}</h3>
            <p className="mt-1" dir="auto" lang={LANG_CODES[language]}>{task.goal}</p>
            <ol className="mt-2 list-decimal space-y-1 pl-6" dir="auto" lang={LANG_CODES[language]}>
              {task.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
            {task.expected && <p className="muted mt-2 text-sm" dir="auto"><strong>Expected:</strong> {task.expected}</p>}
          </div>

          {kind === "circuit" ? (
            <div>
              <iframe
                title="CircuitJS circuit simulator" src={CIRCUIT_URL}
                className="h-[420px] w-full rounded-xl border" style={{ borderColor: "var(--border)" }}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads" loading="lazy"
              />
              <p className="muted mt-1 text-sm">
                Build your circuit above. If the frame stays blank,{" "}
                <a className="underline" href={CIRCUIT_URL} target="_blank" rel="noopener noreferrer">open the simulator in a new tab <ExternalLink size={12} className="inline" aria-hidden /></a>.
                Simulator: CircuitJS by Paul Falstad (GPL).
              </p>
              <p className="muted mt-1 text-sm">
                When you finish: in the simulator choose <strong>File, Export As Text</strong>, copy it, and paste it below so the AI can check it.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-end gap-2">
                <a className="btn btn-primary" href={WOKWI_NEW} target="_blank" rel="noopener noreferrer">
                  <Cpu size={16} aria-hidden /> Open Wokwi (new Arduino Uno project) <ExternalLink size={14} aria-hidden />
                </a>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[14rem] flex-1">
                  <label htmlFor="wokwi-url" className="mb-1 block text-sm font-medium">Saved your project? Paste its Wokwi link to show it here</label>
                  <input id="wokwi-url" className="input" inputMode="url" placeholder="https://wokwi.com/projects/123456789" value={wokwi} onChange={(e) => setWokwi(e.target.value)} dir="ltr" />
                </div>
                <button className="btn" onClick={embedWokwi}>Show project</button>
              </div>
              {wokwiEmbed && (
                <iframe
                  title="Wokwi Arduino simulator" src={wokwiEmbed}
                  className="h-[460px] w-full rounded-xl border" style={{ borderColor: "var(--border)" }}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups" loading="lazy"
                />
              )}
              <p className="muted text-sm">Simulator: Wokwi. If the frame stays blank, open your project in Wokwi directly.</p>
            </div>
          )}

          <div>
            <label htmlFor={`work-${kind}`} className="mb-1 block font-medium">
              {kind === "circuit" ? "Paste your exported circuit text" : "Paste your Arduino code (and diagram.json if you have it)"}
            </label>
            <textarea
              id={`work-${kind}`} className="input font-mono text-sm" rows={8} spellCheck={false} dir="ltr"
              value={work} onChange={(e) => setWork(e.target.value)} style={{ whiteSpace: "pre" }}
            />
          </div>

          {parts.length > 0 && (
            <p className="text-sm" aria-live="polite">
              <strong>Parts found:</strong> {parts.map(([n, c]) => `${c} ${n}`).join(", ")}
            </p>
          )}

          <button className="btn btn-primary" onClick={onReview} disabled={!work.trim() || busy !== ""}>
            {busy === "review" ? <Loader2 className="animate-spin" size={16} aria-hidden /> : <CheckCircle2 size={16} aria-hidden />}
            Check my work with AI
          </button>

          {review && (
            <div className="bubble-bot space-y-2" aria-live="polite">
              <p className="flex items-center gap-2 text-lg font-semibold">{verdictIcon} {verdictText}</p>
              <p className="whitespace-pre-wrap" dir="auto" lang={LANG_CODES[language]}>{review.feedback}</p>
              {review.nextSteps.length > 0 && (
                <ul className="list-disc space-y-1 pl-6" dir="auto" lang={LANG_CODES[language]}>
                  {review.nextSteps.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              )}
              <p className="muted text-sm">The AI reads your text but cannot run it. Use the simulator to confirm the behavior.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ----------------------------------- Lab shell ----------------------------------- */

export default function Lab({ file, language }: { file: File | null; language: string }) {
  const [kind, setKind] = useState<Kind>("code");
  const items: { id: Kind; label: string; icon: React.ReactNode }[] = [
    { id: "code", label: "Code", icon: <Code2 size={16} aria-hidden /> },
    { id: "circuit", label: "Circuit", icon: <CircuitBoard size={16} aria-hidden /> },
    { id: "arduino", label: "Arduino", icon: <Cpu size={16} aria-hidden /> },
  ];
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Lab type" className="flex flex-wrap gap-2">
        {items.map((it) => (
          <button key={it.id} className="btn" aria-pressed={kind === it.id} onClick={() => setKind(it.id)}>
            {it.icon} {it.label}
          </button>
        ))}
      </div>
      <div hidden={kind !== "code"}><CodeLab file={file} language={language} /></div>
      <div hidden={kind !== "circuit"}><HwLab kind="circuit" file={file} language={language} /></div>
      <div hidden={kind !== "arduino"}><HwLab kind="arduino" file={file} language={language} /></div>
    </div>
  );
}
