"use client";

import { useRef, useState } from "react";

type AudioPlayerProps = {
  src: string;
  title: string;
  transcript?: string | null;
  transcriptLabel: string;
  errorLabel: string;
  playLabel: string;
  pauseLabel: string;
};

export function AudioPlayer({
  src,
  title,
  transcript,
  transcriptLabel,
  errorLabel,
  playLabel,
  pauseLabel,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  const handleToggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        await audio.play();
        setHasError(false);
      } catch {
        setHasError(true);
      }
    } else {
      audio.pause();
    }
  };

  return (
    <section className="audio-player">
      <div className="audio-player__controls">
        <button
          type="button"
          onClick={handleToggle}
          className="audio-player__button"
          aria-label={isPlaying ? pauseLabel : playLabel}
        >
          {isPlaying ? "⏸" : "▶"}
        </button>
        <div>
          <p className="audio-player__title">{title}</p>
          {hasError && (
            <p className="audio-player__error" role="alert">
              {errorLabel}
            </p>
          )}
        </div>
      </div>

      {Boolean(transcript) && (
        <details className="audio-player__transcript">
          <summary>{transcriptLabel}</summary>
          <p>{transcript}</p>
        </details>
      )}

      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => setHasError(true)}
      />
    </section>
  );
}
