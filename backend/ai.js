// Helpers around the Gemini SDK: readable errors and a JSON call that falls back to a simpler mode.

// Remove anything that looks like a key or long token before it is logged or shown.
function scrub(text) {
  return String(text ?? "")
    .replace(/[A-Za-z0-9_\-.]{30,}/g, "[hidden]")
    .replace(/\s+/g, " ")
    .slice(0, 220);
}

export function statusOf(e) {
  const n = Number(e?.status ?? e?.code);
  return Number.isInteger(n) ? n : 0;
}

// Turn a Gemini failure into { http, error } with a message a student or developer can act on.
export function explainError(e, model) {
  const status = statusOf(e);
  const raw = scrub(e instanceof Error ? e.message : "");
  console.error(`Gemini error (status ${status || "none"}): ${raw}`);
  if (status === 429) {
    return { http: 429, error: "Gemini's free quota is used up for now. Wait a minute (or until tomorrow) and try again." };
  }
  if (status === 404) {
    return { http: 502, error: `The model "${model}" was not found. Set GEMINI_MODEL in backend/.env to a model your key can use.` };
  }
  if (status === 401 || status === 403 || /api key/i.test(raw)) {
    return { http: 502, error: "Google rejected the API key. Create a fresh key in Google AI Studio and put it in backend/.env." };
  }
  if (status === 503 || status === 500) {
    return { http: 502, error: "Gemini is busy right now. Try again in a moment." };
  }
  if (!status && /fetch failed|ENOTFOUND|ECONN|ETIMEDOUT/i.test(raw)) {
    return { http: 502, error: "The backend cannot reach Google. Check your internet connection." };
  }
  return { http: 502, error: `The AI service failed${status ? ` (code ${status})` : ""}. ${raw}`.trim() };
}

// Ask for JSON. First with a strict schema; if Gemini rejects the schema, retry with plain JSON mode.
// Quota, key and model errors are not retried because a second try cannot fix them.
export async function generateJson(ai, { model, contents, systemInstruction, schema, shape }) {
  try {
    return await ai.models.generateContent({
      model,
      contents,
      config: { systemInstruction, responseMimeType: "application/json", responseSchema: schema },
    });
  } catch (e) {
    if ([401, 403, 404, 429].includes(statusOf(e))) throw e;
    console.error("Strict JSON schema failed, retrying in plain JSON mode.");
    const retry = structuredClone(contents);
    const last = retry[retry.length - 1];
    last.parts.push({ text: `Reply with JSON only, in exactly this shape: ${shape}` });
    return await ai.models.generateContent({
      model,
      contents: retry,
      config: { systemInstruction, responseMimeType: "application/json" },
    });
  }
}
