"use client";

import { useEffect, useMemo, useState } from "react";
import { Howl } from "howler";

type VoicePlayerProps = {
  src: string;
  label: string;
  transcript?: string | null;
};

export function VoicePlayer({ src, label, transcript }: VoicePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const howl = useMemo(
    () =>
      new Howl({
        src: [src],
        html5: true,
        preload: true,
        onend: () => {
          setIsPlaying(false);
          setProgress(0);
        },
      }),
    [src]
  );

  useEffect(() => {
    const interval = setInterval(() => {
      if (howl.playing()) {
        const p = howl.seek() as number;
        const duration = howl.duration();
        setProgress(duration ? (p / duration) * 100 : 0);
      }
    }, 200);

    return () => {
      clearInterval(interval);
      howl.unload();
    };
  }, [howl]);

  const handleToggle = () => {
    if (!howl.playing()) {
      howl.play();
      setIsPlaying(true);
    } else {
      howl.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-3 rounded-3xl border border-amber-100/60 bg-white/95 p-4 shadow-lg shadow-amber-100/40">
      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-500 via-amber-600 to-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-200/60 transition hover:from-amber-600 hover:to-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 touch-manipulation"
        aria-pressed={isPlaying}
        aria-label={label}
      >
        <span aria-hidden>{isPlaying ? "⏸" : "🔊"}</span>
        {isPlaying ? label.replace("Listen", "Pause") : label}
      </button>
      <div className="flex items-center gap-3 text-xs text-slate-500">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-amber-100">
          <div
            className="absolute inset-y-0 left-0 bg-amber-500 transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span>{isPlaying ? "Playing…" : progress > 0 ? `${Math.round(progress)}%` : "Ready"}</span>
      </div>
      {transcript && (
        <details className="cursor-pointer rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <summary className="text-sm font-semibold text-slate-800">Transcript</summary>
          <p className="mt-2 leading-relaxed">{transcript}</p>
        </details>
      )}
    </div>
  );
}
