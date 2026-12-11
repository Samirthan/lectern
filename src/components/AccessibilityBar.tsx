"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { Contrast, Moon, Sun, Type } from "lucide-react";

const KEY = "lectern-prefs";
type Prefs = { dark: boolean; contrast: boolean; dyslexia: boolean; scale: number };
const DEFAULTS: Prefs = { dark: false, contrast: false, dyslexia: false, scale: 1 };
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function getSnapshot() {
  try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
function getServerSnapshot() { return ""; }
function save(p: Prefs) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}
function clamp(n: number) { return Math.min(1.4, Math.max(0.9, Math.round(n * 100) / 100)); }

export default function AccessibilityBar() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const prefs = useMemo<Prefs>(() => {
    try {
      const p = JSON.parse(raw || "{}");
      return {
        dark: !!p.dark,
        contrast: !!p.contrast,
        dyslexia: !!p.dyslexia,
        scale: typeof p.scale === "number" ? clamp(p.scale) : 1,
      };
    } catch {
      return DEFAULTS;
    }
  }, [raw]);

  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("dark", prefs.dark);
    r.classList.toggle("contrast", prefs.contrast);
    r.classList.toggle("dyslexia", prefs.dyslexia);
    r.style.setProperty("--font-scale", String(prefs.scale));
  }, [prefs]);

  const set = (patch: Partial<Prefs>) => save({ ...prefs, ...patch });

  return (
    <div role="toolbar" aria-label="Accessibility settings" className="flex flex-wrap items-center gap-2">
      <button className="btn btn-icon" aria-pressed={prefs.dark} aria-label="Dark mode" onClick={() => set({ dark: !prefs.dark })}>
        {prefs.dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button className="btn btn-icon" aria-pressed={prefs.contrast} aria-label="High contrast" onClick={() => set({ contrast: !prefs.contrast })}>
        <Contrast size={18} />
      </button>
      <button className="btn btn-icon" aria-pressed={prefs.dyslexia} aria-label="Dyslexia-friendly spacing" onClick={() => set({ dyslexia: !prefs.dyslexia })}>
        <Type size={18} />
      </button>
      <button className="btn btn-icon" aria-label="Smaller text" onClick={() => set({ scale: clamp(prefs.scale - 0.1) })}>A-</button>
      <button className="btn btn-icon" aria-label="Larger text" onClick={() => set({ scale: clamp(prefs.scale + 0.1) })}>A+</button>
    </div>
  );
}
