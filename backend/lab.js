import { Type } from "@google/genai";

export const KINDS = ["code", "circuit", "arduino"];

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function parseJson(s, max = 500) {
  if (typeof s !== "string" || s.length > max) return { ok: false };
  try {
    return { ok: true, value: JSON.parse(s) };
  } catch {
    return { ok: false };
  }
}

// ---------- Code task ----------
export const CODE_TASK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    instructions: { type: Type.STRING },
    functionName: { type: Type.STRING },
    starter: { type: Type.STRING },
    tests: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          args: { type: Type.STRING },
          expected: { type: Type.STRING },
        },
        required: ["args", "expected"],
      },
    },
  },
  required: ["title", "instructions", "functionName", "starter", "tests"],
};

// Tests arrive as JSON text (args = a JSON array, expected = any JSON value).
// We parse and bound them so the browser only ever runs plain data.
export function cleanCodeTask(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const functionName = str(r.functionName, 40);
  if (!/^[A-Za-z_$][\w$]*$/.test(functionName)) return null;
  const tests = [];
  for (const t of Array.isArray(r.tests) ? r.tests : []) {
    if (tests.length >= 8) break;
    const a = parseJson(t?.args);
    const e = parseJson(t?.expected);
    if (a.ok && Array.isArray(a.value) && e.ok) tests.push({ args: a.value, expected: e.value });
  }
  const title = str(r.title, 120);
  const instructions = str(r.instructions, 1500);
  const starter = typeof r.starter === "string" ? r.starter.slice(0, 2000) : "";
  if (!title || !instructions || tests.length < 2) return null;
  return { title, instructions, functionName, starter, tests };
}

// ---------- Circuit / Arduino task ----------
export const HW_TASK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    goal: { type: Type.STRING },
    steps: { type: Type.ARRAY, items: { type: Type.STRING } },
    expected: { type: Type.STRING },
  },
  required: ["title", "goal", "steps", "expected"],
};

export function cleanHwTask(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const title = str(r.title, 120);
  const goal = str(r.goal, 800);
  const expected = str(r.expected, 400);
  const steps = (Array.isArray(r.steps) ? r.steps : [])
    .map((s) => str(s, 250))
    .filter(Boolean)
    .slice(0, 8);
  if (!title || !goal || steps.length === 0) return null;
  return { title, goal, steps, expected };
}

// ---------- Review of a student's circuit / sketch ----------
export const REVIEW_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdict: { type: Type.STRING },
    feedback: { type: Type.STRING },
    nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["verdict", "feedback", "nextSteps"],
};

const VERDICTS = ["looks_correct", "needs_work", "unclear"];

export function cleanReview(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const verdict = VERDICTS.includes(r.verdict) ? r.verdict : "unclear";
  const feedback = str(r.feedback, 1500);
  const nextSteps = (Array.isArray(r.nextSteps) ? r.nextSteps : [])
    .map((s) => str(s, 250))
    .filter(Boolean)
    .slice(0, 4);
  if (!feedback) return null;
  return { verdict, feedback, nextSteps };
}
