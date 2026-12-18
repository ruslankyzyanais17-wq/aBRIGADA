"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { AppLanguage } from "@/types/document";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const SPEECH_LOCALE: Record<AppLanguage, string> = {
  ru: "ru-RU",
  kz: "kk-KZ",
  en: "en-US",
};

const VOICE_COPY: Record<
  AppLanguage,
  {
    startMic: string;
    stopMic: string;
    listening: string;
    unsupported: string;
    micDenied: string;
    ttsOn: string;
    ttsOff: string;
  }
> = {
  ru: {
    startMic: "Голосовой ввод (надиктуйте промпт)",
    stopMic: "Остановить запись голоса",
    listening: "Слушаю... Говорите",
    unsupported:
      "Голосовой ввод не поддерживается этим браузером (используйте Chrome / Edge).",
    micDenied: "Нет доступа к микрофону. Разрешите микрофон в браузере.",
    ttsOn: "Озвучка ответов ИИ включена (нажмите чтобы выключить)",
    ttsOff: "Включить голосовую озвучку ответов ИИ",
  },
  kz: {
    startMic: "Дауыспен енгізу (промптты айтыңыз)",
    stopMic: "Дауыс жазуды тоқтату",
    listening: "Тыңдап тұрмын... Айтыңыз",
    unsupported:
      "Бұл браузер дауыспен енгізуді қолдамайды (Chrome / Edge қолданыңыз).",
    micDenied: "Микрофонға рұқсат жоқ. Браузерден микрофонды қосыңыз.",
    ttsOn: "AI жауаптарын дауыстап оқу қосулы",
    ttsOff: "AI жауаптарын дауыстап оқуды қосу",
  },
  en: {
    startMic: "Voice input (speak your prompt)",
    stopMic: "Stop voice recording",
    listening: "Listening... Speak now",
    unsupported:
      "Voice input is not supported in this browser (use Chrome / Edge).",
    micDenied: "Microphone permission denied. Please allow mic access.",
    ttsOn: "AI voice readout ON (click to mute)",
    ttsOff: "Enable AI voice readout",
  },
};

export function speakAiText(text: string, language: AppLanguage): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/[*#`_]/g, "").slice(0, 600);
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = SPEECH_LOCALE[language];
    utterance.rate = 1.03;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore synthesis failures
  }
}

export function stopAiSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

interface VoiceMicButtonProps {
  language: AppLanguage;
  disabled?: boolean;
  onTranscriptChange: (text: string, isFinal: boolean) => void;
  onError?: (message: string) => void;
}

export function VoiceMicButton({
  language,
  disabled = false,
  onTranscriptChange,
  onError,
}: VoiceMicButtonProps) {
  const copy = VOICE_COPY[language];
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup error
      }
    };
  }, []);

  const toggleListening = useCallback(() => {
    if (disabled) return;

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setListening(false);
      return;
    }

    const SpeechCtor =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (!SpeechCtor) {
      onError?.(copy.unsupported);
      return;
    }

    stopAiSpeech();

    try {
      const recognition = new SpeechCtor();
      recognition.lang = SPEECH_LOCALE[language];
      recognition.continuous = true;
      recognition.interimResults = true;

      let committed = "";

      recognition.onstart = () => {
        setListening(true);
      };

      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const piece = result[0]?.transcript ?? "";
          if (result.isFinal) {
            committed = `${committed} ${piece}`.trim();
          } else {
            interim += piece;
          }
        }
        const combined = `${committed} ${interim}`.trim();
        if (combined) {
          onTranscriptChange(combined, interim.length === 0);
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          onError?.(copy.micDenied);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      onError?.(copy.unsupported);
    }
  }, [copy.micDenied, copy.unsupported, disabled, language, listening, onError, onTranscriptChange]);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={toggleListening}
      title={listening ? copy.stopMic : copy.startMic}
      aria-label={listening ? copy.stopMic : copy.startMic}
      className={`p-2.5 rounded-lg border transition-all shrink-0 inline-flex items-center justify-center ${
        listening
          ? "bg-red-600 text-white border-red-600 animate-pulse shadow-sm"
          : "bg-white text-navy-800 border-graphite-300 hover:bg-navy-50 hover:border-navy-400"
      } disabled:opacity-50`}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
}

interface VoiceSpeakerToggleProps {
  enabled: boolean;
  language: AppLanguage;
  onToggle: () => void;
  variant?: "dark" | "light";
}

export function VoiceSpeakerToggle({
  enabled,
  language,
  onToggle,
  variant = "dark",
}: VoiceSpeakerToggleProps) {
  const copy = VOICE_COPY[language];
  return (
    <button
      type="button"
      onClick={() => {
        if (enabled) stopAiSpeech();
        onToggle();
      }}
      title={enabled ? copy.ttsOn : copy.ttsOff}
      aria-label={enabled ? copy.ttsOn : copy.ttsOff}
      className={`p-1.5 rounded-md transition-colors ${
        variant === "dark"
          ? enabled
            ? "bg-sky-400/25 text-sky-200 hover:bg-sky-400/35"
            : "text-navy-200 hover:text-white hover:bg-white/10"
          : enabled
          ? "bg-navy-100 text-navy-900"
          : "text-graphite-500 hover:bg-graphite-100"
      }`}
    >
      {enabled ? (
        <Volume2 className="w-3.5 h-3.5" />
      ) : (
        <VolumeX className="w-3.5 h-3.5" />
      )}
    </button>
  );
}
