"use client";

import { useEffect, useRef, useState } from "react";

import { ProductCard } from "@/components/product/product-card";
import type { ProductSummary } from "@/lib/server/products";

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
  recommendationsTitle: string;
  recommendationsEmpty: string;
  recommendationsCta: string;
  recommendationsReasonLabel: string;
};

type QuestionHistoryItem = {
  id: string;
  prompt: string;
  answer: string | null;
  status: string;
  audioSrc?: string | null;
  audioMimeType?: string | null;
};

type RecommendationResult = ProductSummary & {
  matchScore: number;
  matchedKeywords: string[];
  reason?: string;
  tastingNotes: string[];
  foodPairings: string[];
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
  const [recommendations, setRecommendations] = useState<RecommendationResult[]>([]);
  const [isSearchingRecommendations, setIsSearchingRecommendations] = useState(false);
  const [autoSubmit, setAutoSubmit] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await fetch("/api/qa");
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as { items?: QuestionHistoryItem[] };
        if (Array.isArray(data.items)) {
          setHistory(
            data.items.map((item) => ({
              ...item,
              audioSrc: item.audioSrc ?? null,
              audioMimeType: item.audioMimeType ?? null,
            })),
          );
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
    const resolvedLang = determineRecognitionLanguage(locale);
    recognition.lang = resolvedLang;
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
      // 音声認識が終了したら自動的に送信
      setAutoSubmit(true);
    };

    recognitionRef.current = {
      start: () => {
        recognition.lang = determineRecognitionLanguage(locale);
        recognition.start();
      },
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
      setAutoSubmit(false); // 新しい録音開始時はリセット
      recognitionRef.current.start();
    }
  };

  // 音声認識終了後の自動送信
  useEffect(() => {
    if (autoSubmit && prompt.trim() && !isSubmitting) {
      setAutoSubmit(false);
      // フォームを自動送信
      if (formRef.current) {
        formRef.current.requestSubmit();
      }
    }
  }, [autoSubmit, prompt, isSubmitting]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError(copy.error);
      return;
    }

    setIsSubmitting(true);
    setIsSearchingRecommendations(true);
    setError(null);
    setMessage(copy.thinking);
    setRecommendations([]);

    try {
      const response = await fetch("/api/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmedPrompt, productId, locale }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : copy.error);
      }

      const data = (await response.json()) as {
        question: QuestionHistoryItem;
        audio?: { src: string; mimeType: string } | null;
        recommendations?: RecommendationResult[];
      };

      const questionWithAudio: QuestionHistoryItem = {
        ...data.question,
        audioSrc: data.audio?.src ?? null,
        audioMimeType: data.audio?.mimeType ?? null,
      };

      setHistory((prev) => [questionWithAudio, ...prev].slice(0, 5));
      setPrompt("");
      setMessage(copy.success);
      setRecommendations(data.recommendations ?? []);

      if (questionWithAudio.audioSrc) {
        try {
          const audio = new Audio(questionWithAudio.audioSrc);
          void audio.play();
        } catch (playbackError) {
          console.warn("Failed to auto-play answer audio", playbackError);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.error);
      setRecommendations([]);
      setMessage(null);
    } finally {
      setIsSubmitting(false);
      setIsSearchingRecommendations(false);
    }
  };

  return (
    <section className="voice-question">
      <h2>{copy.title}</h2>
      <form ref={formRef} className="voice-question__form" onSubmit={handleSubmit}>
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
                {item.audioSrc && (
                  <audio
                    className="voice-question__history-audio"
                    controls
                    src={item.audioSrc}
                  >
                    Your browser does not support the audio element.
                  </audio>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="voice-question__recommendations">
        <h3>{copy.recommendationsTitle}</h3>
        {isSearchingRecommendations ? (
          <p>{copy.thinking}</p>
        ) : recommendations.length === 0 ? (
          <p>{copy.recommendationsEmpty}</p>
        ) : (
          <div className="voice-question__recommendation-items">
            {recommendations.map((item) => {
              const summary: ProductSummary = {
                id: item.id,
                slug: item.slug,
                name: item.name,
                shortDescription: item.shortDescription,
                heroImage: item.heroImage,
              };
              const reasonText =
                item.reason ??
                (item.matchedKeywords.length > 0
                  ? item.matchedKeywords.join(", ")
                  : "");

              return (
                <article
                  key={item.id}
                  className="voice-question__recommendation-card"
                >
                  <ProductCard
                    product={summary}
                    href={`/${locale}/products/${item.slug}`}
                    ctaLabel={copy.recommendationsCta}
                  />
                  {reasonText && (
                    <p className="voice-question__recommendation-reason">
                      {copy.recommendationsReasonLabel}: {reasonText}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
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

function determineRecognitionLanguage(locale: string) {
  const normalized = locale.toLowerCase();
  if (typeof navigator !== "undefined") {
    const userLanguages = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : [];

    const prefersEnglish = userLanguages.some((lang) =>
      typeof lang === "string" && lang.toLowerCase().startsWith("en"),
    );

    if (prefersEnglish) {
      return "en-US";
    }
  }

  return speechRecognitionLocale(normalized);
}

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
    vi: "vi-VN",
  };

  return map[locale.toLowerCase()] ?? "en-US";
}
