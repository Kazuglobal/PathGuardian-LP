"use client";

import { useEffect, useMemo, useRef, useState } from "react";

declare global {
  interface Window {
    webkitSpeechRecognition?: typeof SpeechRecognition;
  }
}

type AiQuestionFormProps = {
  locale: string;
  labels: {
    title: string;
    description: string;
    placeholder: string;
    ask: string;
    record: string;
    stop: string;
    saving: string;
  };
};

export function AiQuestionForm({ locale, labels }: AiQuestionFormProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const speechSupported = useMemo(() => {
    if (typeof window === "undefined") return false;
    return "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
  }, []);

  useEffect(() => {
    if (!speechSupported) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
    };

    recognition.onerror = () => {
      setIsRecording(false);
    };

    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [locale, speechSupported]);

  const handleRecordToggle = () => {
    if (!speechSupported || !recognitionRef.current) return;
    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!question.trim()) return;

    setIsSubmitting(true);
    setAnswer(null);

    try {
      // Placeholder for AI integration
      await new Promise((resolve) => setTimeout(resolve, 1200));
      setAnswer("This is a placeholder response. Connect your AI backend to deliver contextual answers.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="grid gap-5 rounded-3xl border border-slate-200/70 bg-white/95 p-6 shadow-lg shadow-slate-200/60">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900 lg:text-xl">{labels.title}</h2>
        <p className="text-sm text-slate-600">{labels.description}</p>
      </div>
      <form onSubmit={handleSubmit} className="grid gap-3">
        <textarea
          className="min-h-[140px] rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200/70 touch-manipulation"
          placeholder={labels.placeholder}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          aria-label={labels.placeholder}
        />
        <div className="flex flex-wrap items-center gap-3">
          {speechSupported && (
            <button
              type="button"
              onClick={handleRecordToggle}
              className={`inline-flex min-h-[46px] items-center gap-2 rounded-full border px-4 py-3 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 touch-manipulation ${
                isRecording
                  ? "border-rose-300 bg-rose-50 text-rose-700 focus-visible:outline-rose-400"
                  : "border-slate-200/70 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-600 focus-visible:outline-brand-300"
              }`}
            >
              {isRecording ? labels.stop : labels.record}
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[46px] items-center rounded-full bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700 px-5 py-3 text-xs font-semibold text-white shadow-lg shadow-brand-200/60 transition hover:from-brand-600 hover:to-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 touch-manipulation disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? labels.saving : labels.ask}
          </button>
        </div>
      </form>
      {answer && (
        <div className="rounded-2xl border border-slate-200/60 bg-slate-50 px-4 py-4 text-sm text-slate-700 shadow-sm">
          <p>{answer}</p>
        </div>
      )}
    </section>
  );
}
