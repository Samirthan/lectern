import Link from "next/link";
import {
  ArrowRight, BookOpenCheck, Eye, FlaskConical, Flame, GraduationCap, Languages, ListChecks, Lock, MessageCircle,
} from "lucide-react";
import AccessibilityBar from "@/components/AccessibilityBar";

const FEATURES = [
  { icon: Languages, title: "20 languages, 3 reading levels", text: "Summaries in Sinhala, Tamil, Hindi, Arabic, Spanish and more, written simply or in depth." },
  { icon: MessageCircle, title: "Ask your lecture", text: "Questions are answered only from your PDF, with the page number next to each fact." },
  { icon: ListChecks, title: "Quizzes and flashcards", text: "Six questions and eight cards per lecture. Cards you miss come back first (spaced repetition)." },
  { icon: FlaskConical, title: "Virtual Lab", text: "Run your code against tests, build circuits in a simulator, wire an Arduino, and get AI hints." },
  { icon: Flame, title: "Progress that sticks", text: "A dashboard with study streaks, weekly activity, quiz scores and badges, all kept on your device." },
  { icon: Eye, title: "Accessible by design", text: "Dark mode, high contrast, dyslexia-friendly spacing, text size, read-aloud and full keyboard use." },
];

const STEPS = [
  { n: "1", title: "Add a lecture", text: "Drop in a PDF of slides or notes (up to 10 MB)." },
  { n: "2", title: "Choose your language", text: "Pick from 20 languages and a reading level." },
  { n: "3", title: "Learn and practice", text: "Summarize, ask, quiz yourself and try the lab." },
];

const SCRIPTS = ["English", "සිංහල", "தமிழ்", "हिन्दी", "বাংলা", "اردو", "العربية", "Español", "Français", "Kiswahili", "中文", "日本語", "한국어"];

export default function Home() {
  return (
    <div className="landing">
      <a href="#features" className="sr-only focus:not-sr-only">Skip to features</a>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5">
        <Link href="/" className="flex items-center gap-3" aria-label="Lectern home">
          <span className="btn-primary grid h-11 w-11 place-items-center rounded-xl" aria-hidden><GraduationCap /></span>
          <span className="text-2xl font-bold">Lectern</span>
        </Link>
        <nav aria-label="Home" className="flex flex-wrap items-center gap-2">
          <a href="#features" className="btn">Features</a>
          <a href="#how" className="btn">How it works</a>
          <Link href="/app" className="btn btn-primary">Open Lectern <ArrowRight size={16} aria-hidden /></Link>
          <AccessibilityBar />
        </nav>
      </header>

      <main>
        <section className="hero mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="chip inline-block" style={{ cursor: "default" }}>Ryze Hacks 2026 · Accessible education</p>
            <h1 className="gradient-text mt-4 text-4xl font-extrabold leading-tight sm:text-6xl">Learn any lecture in your own language.</h1>
            <p className="muted mt-5 max-w-xl text-lg">
              Lectern is a free AI study companion. Upload your slides, read a clear summary in Sinhala, Tamil or 18 other
              languages, ask questions, test yourself and practice in a virtual lab.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/app" className="btn btn-primary" style={{ padding: "0.85rem 1.4rem", fontSize: "1.05rem" }}>
                Start studying <ArrowRight size={18} aria-hidden />
              </Link>
              <Link href="/app/lab" className="btn" style={{ padding: "0.85rem 1.4rem", fontSize: "1.05rem" }}>
                Try the Virtual Lab
              </Link>
            </div>
            <p className="muted mt-4 text-sm">No PDF handy? Open the app and press <strong>Use the sample lecture</strong>.</p>
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Some supported languages" lang="mul">
              {SCRIPTS.map((s) => <li key={s} className="chip" style={{ cursor: "default" }}>{s}</li>)}
              <li className="chip" style={{ cursor: "default" }}>and 7 more</li>
            </ul>
          </div>

          <div className="preview card" aria-hidden="true">
            <div className="mb-3 flex items-center gap-2">
              <span className="tab" aria-selected="true"><BookOpenCheck size={16} /> Summary</span>
              <span className="tab"><MessageCircle size={16} /> Ask AI</span>
              <span className="tab"><ListChecks size={16} /> Quiz</span>
            </div>
            <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">Example preview</p>
            <p className="muted text-xs font-semibold uppercase tracking-wide">Sample, Sinhala</p>
            <p className="mt-1 text-lg font-bold">ප්‍රභාසංශ්ලේෂණය</p>
            <p className="muted text-sm">Photosynthesis</p>
            <p className="muted mt-3 text-xs font-semibold uppercase tracking-wide">Sample, Tamil</p>
            <p className="mt-1 text-lg font-bold">ஒளிச்சேர்க்கை</p>
            <p className="muted text-sm">Photosynthesis</p>
            <div className="bubble-bot mt-4 text-sm">Plants turn light into food using chlorophyll. (Page 3)</div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="badge" data-earned="true"><span className="font-semibold">7-day streak</span><span className="muted">Keep going</span></div>
              <div className="badge"><span className="font-semibold">Quiz score</span><span className="muted">5 / 6</span></div>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="features-h">
          <h2 id="features-h" className="text-3xl font-extrabold">Everything a student needs in one place</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="card">
                <span className="stat-icon" aria-hidden><f.icon size={22} /></span>
                <h3 className="mt-3 text-lg font-semibold">{f.title}</h3>
                <p className="muted mt-1">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="how-h">
          <h2 id="how-h" className="text-3xl font-extrabold">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="card flex gap-4">
                <span className="btn-primary grid h-10 w-10 shrink-0 place-items-center rounded-full font-bold" aria-hidden>{s.n}</span>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="trust-h">
          <div className="card flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 id="trust-h" className="flex items-center gap-2 text-2xl font-extrabold"><Lock size={22} aria-hidden /> Private and open source</h2>
              <p className="muted mt-2">
                Lectern never stores your PDF. Your progress stays in your own browser. The AI is told to treat your documents as
                untrusted text, and the whole project is open source under the MIT license.
              </p>
            </div>
            <Link href="/app" className="btn btn-primary">Open Lectern <ArrowRight size={16} aria-hidden /></Link>
          </div>
        </section>
      </main>

      <footer className="muted mx-auto max-w-6xl px-4 pb-12 pt-4 text-sm">
        Built by Jeyaraj Samirthan for Ryze Hacks 2026 with Google Gemini. Circuit simulator: CircuitJS by Paul Falstad. Arduino simulator: Wokwi.{" "}
        <a className="underline" href="https://github.com/Samirthan/lectern" target="_blank" rel="noopener noreferrer">Source on GitHub</a>.
      </footer>
    </div>
  );
}
