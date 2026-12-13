// Minimal types for the browser's speech recognition (not in TypeScript's default DOM types).
export type RecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
};
export type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function explainSpeechError(code: string, language: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow the microphone for this site in your browser, then try again.";
    case "no-speech":
      return "I did not hear anything. Press the microphone and speak again.";
    case "audio-capture":
      return "No microphone was found.";
    case "language-not-supported":
      return `Your browser cannot listen in ${language}. Type your question, or switch the language to English.`;
    case "network":
      return "Voice input needs an internet connection.";
    case "aborted":
      return "";
    default:
      return "Voice input did not work. You can type your question instead.";
  }
}
