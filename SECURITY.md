# Security policy

## Reporting a vulnerability

Please report security problems privately, not in a public issue.

Use GitHub's **Report a vulnerability** button on the repository's *Security* tab
(private vulnerability reporting). If that is not available, email the maintainer at
the address on the GitHub profile https://github.com/Samirthan.

Please include what you found, the steps to reproduce it, and the impact you expect.
This is a student project, so replies are best effort, but reports are taken seriously.

## Supported versions

Only the latest commit on `main` is supported.

## How Lectern handles data

- Uploaded PDFs are held in memory for one request and are **never written to disk or stored**.
- The text of a PDF is sent to the Google Gemini API to produce answers.
- Study progress (streaks, flashcard boxes, preferences) is stored only in your own browser (`localStorage`).
- The Gemini API key lives only on the backend, in an environment variable or a secret manager.
  It is never sent to the browser and must never be committed.

## Built-in protections

- Uploads are limited to 10 MB and must start with the real PDF signature (`%PDF-`).
- Requests are validated against allow-lists (languages, reading levels, lab types) and size limits.
- A per-IP rate limit and a CORS allow-list restrict who can call the API.
- The AI is instructed to treat PDFs, student code and circuit text as untrusted data (prompt-injection defense),
  and its structured output is sanitized before it reaches the page.
- Student code is run only inside a Web Worker with network APIs disabled and a 3 second time limit.
- CodeQL code scanning and Dependabot updates are configured in `.github/`. GitHub secret scanning and push protection should be turned on in the repository settings.

## If a key leaks

Delete it immediately in Google AI Studio, create a new one, and update the backend secret.
