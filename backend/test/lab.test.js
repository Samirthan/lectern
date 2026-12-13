import test from "node:test";
import assert from "node:assert/strict";
import { cleanCodeTask, cleanHwTask, cleanReview } from "../lab.js";

const good = {
  title: "Sum evens",
  instructions: "Sum the even numbers",
  functionName: "sumEvens",
  starter: "function sumEvens(n){}",
  tests: [
    { args: "[[1,2,3,4]]", expected: "6" },
    { args: "[[]]", expected: "0" },
    { args: "bad", expected: "1" },
    { args: "{}", expected: "1" },
  ],
};

test("code task keeps only valid tests", () => {
  const t = cleanCodeTask(good);
  assert.equal(t.tests.length, 2);
  assert.equal(t.tests[0].expected, 6);
});
test("code task rejects unsafe function names", () => {
  assert.equal(cleanCodeTask({ ...good, functionName: "x;alert(1)" }), null);
  assert.equal(cleanCodeTask({ ...good, functionName: "a b" }), null);
});
test("code task needs at least two tests and real input", () => {
  assert.equal(cleanCodeTask({ ...good, tests: [good.tests[0]] }), null);
  assert.equal(cleanCodeTask(null), null);
  assert.equal(cleanCodeTask("text"), null);
});
test("oversized test data is dropped", () => {
  const big = { args: "[" + "1,".repeat(400) + "1]", expected: "1" };
  assert.equal(cleanCodeTask({ ...good, tests: [big, good.tests[0], good.tests[1]] }).tests.length, 2);
});
test("hardware task cleaning", () => {
  assert.equal(cleanHwTask({ title: "a", goal: "b", steps: ["x", "", 5], expected: "e" }).steps.length, 1);
  assert.equal(cleanHwTask({ title: "a", goal: "b", steps: [] }), null);
});
test("review verdict is restricted to known values", () => {
  assert.equal(cleanReview({ verdict: "pwned", feedback: "f", nextSteps: [] }).verdict, "unclear");
  assert.equal(cleanReview({ verdict: "needs_work", feedback: "" }), null);
});
