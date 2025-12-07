import "server-only";

import type { Locale } from "@/app/i18n/settings";

const ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1";
const DEFAULT_MODEL_ID = "eleven_multilingual_v2";
const DEFAULT_OUTPUT_FORMAT = "mp3_44100_128";

type GenerateSpeechOptions = {
  text: string;
  locale: Locale;
};

export type GeneratedSpeech =
  | { src: string; mimeType: string }
  | { src: null; mimeType: null };

export async function generateSpeechFromText({
  text,
  locale,
}: GenerateSpeechOptions): Promise<GeneratedSpeech> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = resolveVoiceId(locale);

  // デバッグログ: 環境変数の状態を確認
  if (!apiKey) {
    console.warn("[tts] ELEVENLABS_API_KEY is not set");
  }
  if (!voiceId) {
    console.warn("[tts] ELEVENLABS_VOICE_ID is not set for locale:", locale);
  }
  if (!text.trim()) {
    console.warn("[tts] Text is empty");
  }

  if (!apiKey || !voiceId || !text.trim()) {
    return { src: null, mimeType: null };
  }

  console.log("[tts] Generating speech for locale:", locale, "with voice:", voiceId);

  const modelId =
    process.env.ELEVENLABS_MODEL_ID && process.env.ELEVENLABS_MODEL_ID.trim().length > 0
      ? process.env.ELEVENLABS_MODEL_ID
      : DEFAULT_MODEL_ID;

  const outputFormat =
    process.env.ELEVENLABS_OUTPUT_FORMAT &&
    process.env.ELEVENLABS_OUTPUT_FORMAT.trim().length > 0
      ? process.env.ELEVENLABS_OUTPUT_FORMAT
      : DEFAULT_OUTPUT_FORMAT;

  try {
    const response = await fetch(
      `${ELEVENLABS_API_BASE}/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          text,
          model_id: modelId,
          output_format: outputFormat,
          voice_settings: {
            stability: 0.4,
            similarity_boost: 0.8,
          },
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error(
        "[tts] ElevenLabs request failed",
        response.status,
        errorText,
      );
      return { src: null, mimeType: null };
    }

    console.log("[tts] Speech generated successfully");

    const mimeType =
      response.headers.get("content-type") ??
      (outputFormat.startsWith("mp3") ? "audio/mpeg" : "audio/wav");

    const buffer = Buffer.from(await response.arrayBuffer());
    const base64 = buffer.toString("base64");

    return {
      src: `data:${mimeType};base64,${base64}`,
      mimeType,
    };
  } catch (error) {
    console.warn("[tts] Failed to generate speech", error);
    return { src: null, mimeType: null };
  }
}

function resolveVoiceId(locale: Locale): string | null {
  const defaultId = process.env.ELEVENLABS_VOICE_ID?.trim();
  const perLocaleKey = `ELEVENLABS_VOICE_ID_${locale
    .toUpperCase()
    .replace(/-/g, "_")}`;
  const perLocaleId = process.env[perLocaleKey as keyof NodeJS.ProcessEnv]?.trim();

  if (perLocaleId && perLocaleId.length > 0) {
    return perLocaleId;
  }

  return defaultId && defaultId.length > 0 ? defaultId : null;
}
