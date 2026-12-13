# Lectern

**An accessible AI study companion.** Upload a lecture PDF and learn it in your own language: a clear summary in
20 languages (including Sinhala and Tamil), questions answered with page numbers, quizzes with spaced-repetition
flashcards, and a Virtual Lab for code, circuits and Arduino.

Built by [Jeyaraj Samirthan](https://github.com/Samirthan) for **Ryze Hacks 2026** (tracks: *Accessible Education* and *AI in Education*).

[![CI](https://github.com/Samirthan/lectern/actions/workflows/ci.yml/badge.svg)](https://github.com/Samirthan/lectern/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Samirthan/lectern/actions/workflows/codeql.yml/badge.svg)](https://github.com/Samirthan/lectern/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

![Lectern home page](docs/screenshots/home.png)

## Why Lectern

Many students are taught in a language that is not the one they think in, and many have needs that standard study tools
ignore: dyslexia, low vision, or no one nearby to ask. Lectern turns the lecture they already have into something they can
read, hear, question and practice, in their own language, and keeps accessibility settings one click away on every page.

## Features

| | |
|---|---|
| **Summaries** | 20 languages, 3 reading levels (simple, standard, advanced), read aloud, copy and download |
| **Ask your lecture** | Answers come only from the PDF and cite page numbers. Ask by typing or by voice, and listen to the answers |
| **Quiz and flashcards** | 6 multiple-choice questions with explanations and 8 flashcards. Cards use a 5-box Leitner spaced-repetition system |
| **Review reminders** | A 1, 3, 7 and 14 day review plan as Google Calendar links or a standard `.ics` file |
| **Virtual Lab** | *Code:* tests run in a sandboxed Web Worker, with AI hints that never reveal the answer. *Circuit:* embedded CircuitJS simulator plus AI review of the exported circuit. *Arduino:* Wokwi link and embed plus AI review of the sketch. Tasks can be generated from the lecture |
| **Dashboard** | Study streak, weekly activity, quiz average, cards mastered, focus timer and badges, all stored in the browser |
| **Accessibility** | Dark mode, high contrast, dyslexia-friendly spacing, text size, full keyboard use, ARIA labels, right-to-left text support, self-hosted Lexend and Noto Sans Sinhala/Tamil fonts |

## Screenshots

| Dashboard | Virtual Lab |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Virtual Lab](docs/screenshots/lab.png) |
| **Dark mode** | **Phone** |
| ![Dark mode](docs/screenshots/dashboard-dark.png) | ![Mobile layout](docs/screenshots/mobile.png) |

## How it works

```mermaid
flowchart LR
  U[Student's browser<br/>Next.js static site] -->|PDF + language + question| B[Express API<br/>Cloud Run]
  B -->|PDF + prompt, JSON schema| G[Google Gemini API]
  G -->|structured answer| B
  B -->|validated and sanitized JSON| U
  U --- L[(localStorage<br/>progress, flashcard boxes)]
  U -->|iframe| C[CircuitJS]
  U -->|iframe / link| W[Wokwi]
  U -->|runs tests| K[Web Worker sandbox]
```

The backend never stores files. Everything the model returns is checked and size-limited before the page sees it.

## Google and GitHub in this project

- **Google Gemini API** (`@google/genai`, default model `gemini-2.5-flash`, set with `GEMINI_MODEL`): summaries, cited chat, quizzes, lab tasks, hints and reviews.
- **Google Cloud Run** hosts the API and **Firebase Hosting** serves the website ([deploy guide](docs/DEPLOY.md)). **Secret Manager** holds the API key.
- **Google Calendar** links and `.ics` export for review reminders. **Noto** font families, self-hosted.
- **GitHub Actions** CI (lint, build, static export, backend tests), **CodeQL** scanning, **Dependabot**, and a `SECURITY.md` policy.

## Run it locally

You need Node.js 22 and a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

```powershell
git clone https://github.com/Samirthan/lectern.git
cd lectern

# Backend (port 4000)
cd backend
npm install
Copy-Item .env.example .env        # then put your key after GEMINI_API_KEY= in .env (never commit it)
npm run dev
```

In a second terminal:

```powershell
cd lectern
npm install
npm run dev                         # http://localhost:3000
```

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | backend | Required. Your Gemini key (kept server-side only) |
| `GEMINI_MODEL` | backend | Optional. Defaults to `gemini-2.5-flash` |
| `PORT` | backend | Optional. Defaults to 4000 (Cloud Run sets 8080) |
| `ALLOWED_ORIGINS` | backend | Optional. Comma-separated allowed website origins. Defaults to `http://localhost:3000` |
| `TRUST_PROXY` | backend | Set to `1` behind a proxy such as Cloud Run so rate limiting sees real client IPs |
| `NEXT_PUBLIC_API_URL` | frontend build | Backend address. Defaults to `http://localhost:4000` |
| `STATIC_EXPORT` | frontend build | Set to `1` to write a static site to `out/` for Firebase Hosting |

### Checks

```powershell
npm run lint; npm run build         # frontend
cd backend; npm test                # backend: sanitizers, error handling, retry logic
```

## Security and privacy

- PDFs are processed in memory and **never stored**. Their text is sent to Google Gemini to produce results.
- Uploads are limited to 10 MB and must have the real `%PDF-` signature. Inputs are checked against allow-lists and size limits.
- Per-IP rate limiting and a CORS allow-list protect the API. The API key never reaches the browser.
- The model is told to treat PDFs, student code and circuit text as untrusted data. Its JSON output is sanitized (for example, lab function names must be plain identifiers, and test data is parsed and bounded).
- Student code runs in a Web Worker with network APIs disabled and a 3 second time limit.
- See [SECURITY.md](SECURITY.md) to report a vulnerability.

## Known limitations

- AI answers can be wrong. Summaries and quizzes in every language are generated by Gemini, and quality varies by language, so important facts should be checked against the source.
- The circuit and Arduino checks are an AI review of exported text. They cannot run the simulation, so the simulator remains the final test.
- Voice input and read-aloud use the browser's built-in speech features. Support for languages such as Sinhala and Tamil depends on the browser and device, and voice input needs an internet connection.
- The free Gemini tier has rate and daily limits, so heavy use can be refused until the quota resets.
- Progress is stored per browser, so clearing site data or switching device starts fresh.

## Roadmap

Live lecture room with translated captions, handwritten-note OCR, offline mode (PWA), teacher view.

## Credits and licenses

- Code: [MIT](LICENSE).
- [CircuitJS](https://falstad.com/circuit/) by Paul Falstad (GPL) is embedded from falstad.com in an iframe and is not bundled or modified.
- [Wokwi](https://wokwi.com) is linked and embedded for Arduino simulation.
- Fonts: Lexend and Noto Sans Sinhala / Tamil (SIL Open Font License) via Fontsource. Icons: [Lucide](https://lucide.dev) (ISC).
- Built with Next.js, React, Tailwind CSS, Express, Multer and the Google Gen AI SDK.
