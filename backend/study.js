// Cleans the AI output so the frontend only ever receives well-formed quiz and flashcard data.
export function cleanStudy(raw) {
  const qs = Array.isArray(raw?.questions) ? raw.questions : [];
  const cs = Array.isArray(raw?.cards) ? raw.cards : [];

  const questions = qs
    .map((q) => ({
      question: String(q?.question ?? "").slice(0, 400),
      options: Array.isArray(q?.options) ? q.options.slice(0, 4).map((o) => String(o).slice(0, 200)) : [],
      answer: Number.isInteger(q?.answer) ? q.answer : -1,
      explanation: String(q?.explanation ?? "").slice(0, 500),
    }))
    .filter((q) => q.question && q.options.length === 4 && q.options.every(Boolean) && q.answer >= 0 && q.answer < 4)
    .slice(0, 10);

  const cards = cs
    .map((c) => ({ front: String(c?.front ?? "").slice(0, 200), back: String(c?.back ?? "").slice(0, 400) }))
    .filter((c) => c.front && c.back)
    .slice(0, 12);

  return { questions, cards };
}
