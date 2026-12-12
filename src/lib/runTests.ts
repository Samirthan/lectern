export type TestCase = { args: unknown[]; expected: unknown };
export type TestResult = { pass: boolean; args: string; expected: string; got: string };
export type RunOutcome = { error?: string; results: TestResult[] };

const FN_NAME = /^[A-Za-z_$][\w$]*$/;
const TIMEOUT_MS = 3000;

// The student's code runs in a Web Worker: it has no access to the page, cookies or storage,
// network APIs are switched off, and the worker is killed after 3 seconds (infinite loops).
const WORKER_SOURCE = `
self.onmessage = (e) => {
  const { code, fn, tests } = e.data;
  for (const k of ["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","indexedDB"]) {
    try { self[k] = undefined; } catch (_) {}
  }
  let f;
  try {
    f = new Function(code + "\\n;return typeof " + fn + " === 'function' ? " + fn + " : undefined;")();
  } catch (err) {
    self.postMessage({ error: "Your code has an error: " + String(err && err.message ? err.message : err), results: [] });
    return;
  }
  if (typeof f !== "function") {
    self.postMessage({ error: "Define a function named " + fn + ".", results: [] });
    return;
  }
  const show = (v) => { try { return v === undefined ? "undefined" : JSON.stringify(v); } catch (_) { return String(v); } };
  const results = [];
  for (const t of tests) {
    const expected = show(t.expected);
    const args = show(t.args);
    try {
      const got = show(f(...JSON.parse(JSON.stringify(t.args))));
      results.push({ pass: got === expected, args, expected, got });
    } catch (err) {
      results.push({ pass: false, args, expected, got: "Error: " + String(err && err.message ? err.message : err) });
    }
  }
  self.postMessage({ results });
};
`;

export function runTests(code: string, fn: string, tests: TestCase[]): Promise<RunOutcome> {
  return new Promise((resolve) => {
    if (!FN_NAME.test(fn)) {
      resolve({ error: "Invalid function name.", results: [] });
      return;
    }
    if (typeof Worker === "undefined") {
      resolve({ error: "This browser cannot run code tests.", results: [] });
      return;
    }
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    const done = (out: RunOutcome) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(out);
    };
    const timer = setTimeout(
      () => done({ error: "Timed out after 3 seconds. Is there an infinite loop?", results: [] }),
      TIMEOUT_MS,
    );
    worker.onmessage = (e: MessageEvent<RunOutcome>) => done(e.data);
    worker.onerror = (e) => done({ error: `Your code has an error: ${e.message}`, results: [] });
    worker.postMessage({ code, fn, tests });
  });
}
