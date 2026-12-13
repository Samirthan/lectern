import test from "node:test";
import assert from "node:assert/strict";
import { explainError, generateJson } from "../ai.js";

const err = (status, msg) => Object.assign(new Error(msg), { status });
console.error = () => {}; // keep test output quiet

test("quota error is explained", () => {
  const r = explainError(err(429, "x"), "m");
  assert.equal(r.http, 429);
  assert.match(r.error, /quota/);
});
test("missing model names the model", () => {
  assert.match(explainError(err(404, "x"), "gemini-x").error, /gemini-x/);
});
test("bad key is explained", () => {
  assert.match(explainError(err(403, "x"), "m").error, /API key/);
  assert.match(explainError(err(400, "API key not valid"), "m").error, /API key/);
});
test("network failure is explained", () => {
  assert.match(explainError(new Error("fetch failed"), "m").error, /internet/);
});
test("long tokens (keys) are never shown", () => {
  const leak = "AQ.Ab8RN6" + "x".repeat(40);
  assert.ok(!explainError(err(418, "bad " + leak), "m").error.includes("AQ.Ab8"));
});
test("falls back to plain JSON mode when the schema is rejected", async () => {
  const calls = [];
  const ai = { models: { generateContent: async (a) => {
    calls.push(a.config.responseSchema ? "schema" : "plain");
    if (a.config.responseSchema) throw err(400, "schema bad");
    return { text: "{}" };
  } } };
  const out = await generateJson(ai, { model: "m", contents: [{ role: "user", parts: [{ text: "hi" }] }], schema: {}, shape: "{}" });
  assert.deepEqual(calls, ["schema", "plain"]);
  assert.equal(out.text, "{}");
});
test("quota errors are not retried", async () => {
  let n = 0;
  const ai = { models: { generateContent: async () => { n++; throw err(429, "q"); } } };
  await assert.rejects(generateJson(ai, { model: "m", contents: [{ role: "user", parts: [{ text: "hi" }] }], schema: {}, shape: "" }));
  assert.equal(n, 1);
});
