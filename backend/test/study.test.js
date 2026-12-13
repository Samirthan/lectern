import test from "node:test";
import assert from "node:assert/strict";
import { cleanStudy } from "../study.js";

const q = (over = {}) => ({ question: "What?", options: ["a", "b", "c", "d"], answer: 2, explanation: "Because", ...over });

test("valid questions and cards pass", () => {
  const r = cleanStudy({ questions: [q()], cards: [{ front: "f", back: "b" }] });
  assert.equal(r.questions.length, 1);
  assert.equal(r.cards.length, 1);
});
test("questions need exactly four options and an answer from 0 to 3", () => {
  const r = cleanStudy({ questions: [q({ options: ["a", "b"] }), q({ answer: 7 }), q({ answer: "1" }), q()], cards: [] });
  assert.equal(r.questions.length, 1);
});
test("junk input gives empty lists, not a crash", () => {
  for (const junk of [null, undefined, "x", 5, [], { questions: "no" }]) {
    const r = cleanStudy(junk);
    assert.deepEqual([r.questions.length, r.cards.length], [0, 0]);
  }
});
test("lists are capped", () => {
  const r = cleanStudy({ questions: Array.from({ length: 30 }, () => q()), cards: Array.from({ length: 30 }, () => ({ front: "f", back: "b" })) });
  assert.ok(r.questions.length <= 10 && r.cards.length <= 12);
});
