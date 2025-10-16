"use client";

import { useEffect, useRef, useState } from "react";

type VoiceQuestionCopy = {
  title: string;
  placeholder: string;
  record: string;
  stop: string;
  send: string;
  unsupported: string;
  thinking: string;
  success: string;
  historyTitle: string;
  emptyHistory: string;
  error: string;
};

type QuestionHistoryItem = {
  id: string;
  prompt: string;
  answer: string | null;
  status: string;
};

type VoiceQuestionProps = {
  locale: string;
  productId?: string;
  copy: VoiceQuestionCopy;
};

export function VoiceQuestion({ locale, productId, copy }: VoiceQuestionProps) {
  const [prompt, setPrompt] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<QuestionHistoryItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [supportsSpeech, setSupportsSpeech] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await fetch("/api/qa");
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as { items?: QuestionHistoryItem[] };
        if (Array.isArray(data.items)) {
          setHistory(data.items);
        }
      } catch (err) {
        console.error("Failed to load QA history", err);
      }
    };

    loadHistory();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const speechEnabled =
      typeof (window as BrowserSpeechWindow).SpeechRecognition !== "undefined" ||
      typeof (window as BrowserSpeechWindow).webkitSpeechRecognition !== "undefined";
    setSupportsSpeech(speechEnabled);
  }, []);

  useEffect(() => {
    if (!supportsSpeech || typeof window === "undefined") {
      return;
    }

    const SpeechRecognition =
      (window as BrowserSpeechWindow).SpeechRecognition ??
      (window as BrowserSpeechWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = speechRecognitionLocale(locale);
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsRecording(true);
      setMessage(null);
      setError(null);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ");
      setPrompt(transcript.trim());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      console.error("Speech recognition error", event.error);
      setError(copy.error);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = {
      start: () => recognition.start(),
      stop: () => recognition.stop(),
      abort: () => recognition.abort(),
    };

    return () => {
      recognition.abort();
    };
  }, [supportsSpeech, locale, copy.error]);

  const handleToggleRecording = () => {
    if (!supportsSpeech || !recognitionRef.current) {
      setError(copy.unsupported);
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!prompt.trim()) {
      setError(copy.error);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setMessage(copy.thinking);

    try {
      const response = await fetch("/api/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, productId, locale }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : copy.error);
      }

      const { question } = (await response.json()) as { question: QuestionHistoryItem };
      setHistory((prev) => [question, ...prev].slice(0, 5));
      setPrompt("");
      setMessage(copy.success);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="voice-question">
      <h2>{copy.title}</h2>
      <form className="voice-question__form" onSubmit={handleSubmit}>
        <textarea
          className="voice-question__input"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={copy.placeholder}
          rows={3}
        />
        <div className="voice-question__actions">
          <button
            type="button"
            onClick={handleToggleRecording}
            className="voice-question__button"
            disabled={!supportsSpeech || isSubmitting}
          >
            {isRecording ? copy.stop : copy.record}
          </button>
          <button
            type="submit"
            className="voice-question__button voice-question__button--primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? copy.thinking : copy.send}
          </button>
        </div>
      </form>

      {message && <p className="voice-question__message">{message}</p>}
      {error && <p className="voice-question__error" role="alert">{error}</p>}

      <section className="voice-question__history">
        <h3>{copy.historyTitle}</h3>
        {history.length === 0 ? (
          <p>{copy.emptyHistory}</p>
        ) : (
          <ul>
            {history.map((item) => (
              <li key={item.id}>
                <p className="voice-question__history-prompt">{item.prompt}</p>
                {item.answer && (
                  <p className="voice-question__history-answer">{item.answer}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

type BrowserSpeechWindow = Window &
  typeof globalThis & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type SpeechRecognitionHandle = Pick<
  SpeechRecognitionInstance,
  "start" | "stop" | "abort"
>;

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: () => void;
  onresult: (event: SpeechRecognitionEventLike) => void;
  onerror: (event: SpeechRecognitionErrorEventLike) => void;
  onend: () => void;
};

type SpeechRecognitionEventLike = {
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionResultLike = {
  0?: SpeechRecognitionAlternativeLike;
  length: number;
};

type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionErrorEventLike = {
  error: string;
};

function speechRecognitionLocale(locale: string) {
  const map: Record<string, string> = {
    ja: "ja-JP",
    en: "en-US",
    "zh-hans": "zh-CN",
    "zh-hant": "zh-TW",
    ko: "ko-KR",
    th: "th-TH",
    fr: "fr-FR",
    es: "es-ES",
    de: "de-DE",
    it: "it-IT",
  };

  return map[locale.toLowerCase()] ?? "en-US";
}
