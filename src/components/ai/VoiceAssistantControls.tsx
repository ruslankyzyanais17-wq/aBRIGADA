"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Loader2,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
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
  maxAlternatives?: number;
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

export type VoicePhase = "idle" | "listening" | "recording" | "transcribing";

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
    recording: string;
    transcribing: string;
    stopBtn: string;
    sendNowBtn: string;
    unsupported: string;
    micDenied: string;
    noMic: string;
    networkBlocked: string;
    browserClosed: string;
    ttsOn: string;
    ttsOff: string;
  }
> = {
  ru: {
    startMic: "Голосовой ввод (надиктуйте промпт)",
    stopMic: "Остановить запись голоса",
    listening: "Слушаю... Говорите в микрофон",
    recording: "Идёт запись голоса (Whisper)...",
    transcribing: "Распознаю голосовое сообщение...",
    stopBtn: "Стоп",
    sendNowBtn: "Отправить",
    unsupported:
      "Встроенное распознавание речи не поддерживается этим браузером. Используйте Google Chrome или укажите OPENAI_API_KEY для серверного Whisper.",
    micDenied:
      "Доступ к микрофону запрещён. Нажмите на значок замка/микрофона в адресной строке браузера и разрешите микрофон.",
    noMic:
      "Микрофон не обнаружен или занят другой программой. Проверьте подключение микрофона в настройках Windows.",
    networkBlocked:
      "Ошибка сети распознавания речи (network): ваш браузер (Edge / Brave / Opera / Яндекс или VPN) блокирует встроенный сервис Google Speech. Откройте страницу в Google Chrome или добавьте OPENAI_API_KEY в Vercel для Whisper.",
    browserClosed:
      "Браузер сразу завершил сессию распознавания речи. Проверьте разрешение микрофона или откройте сайт в Google Chrome.",
    ttsOn: "Озвучка ответов ИИ включена (нажмите чтобы выключить)",
    ttsOff: "Включить голосовую озвучку ответов ИИ",
  },
  kz: {
    startMic: "Дауыспен енгізу (промптты айтыңыз)",
    stopMic: "Дауыс жазуды тоқтату",
    listening: "Тыңдап тұрмын... Микрофонға айтыңыз",
    recording: "Дауыс жазылуда (Whisper)...",
    transcribing: "Дауыстық хабарлама танылуда...",
    stopBtn: "Тоқтату",
    sendNowBtn: "Жіберу",
    unsupported:
      "Бұл браузер кірістірілген дауыс тануды қолдамайды. Google Chrome қолданыңыз немесе серверлік Whisper үшін OPENAI_API_KEY қосыңыз.",
    micDenied:
      "Микрофонға рұқсат жоқ. Браузердің мекенжай жолағындағы микрофон белгішесін басып, рұқсат беріңіз.",
    noMic:
      "Микрофон табылмады немесе басқа бағдарлама пайдаланып жатыр. Windows баптауларын тексеріңіз.",
    networkBlocked:
      "Дауыс тану желісінің қатесі (network): бұл браузер (Edge / Brave / Opera / VPN) Google Speech қызметін бұғаттайды. Google Chrome-да ашыңыз немесе OPENAI_API_KEY қосыңыз.",
    browserClosed:
      "Браузер дауыс тану сессиясын бірден аяқтады. Микрофон рұқсатын тексеріңіз немесе Google Chrome қолданыңыз.",
    ttsOn: "AI жауаптарын дауыстап оқу қосулы",
    ttsOff: "AI жауаптарын дауыстап оқуды қосу",
  },
  en: {
    startMic: "Voice input (speak your prompt)",
    stopMic: "Stop voice recording",
    listening: "Listening... Speak into your microphone",
    recording: "Recording audio (Whisper)...",
    transcribing: "Transcribing voice message...",
    stopBtn: "Stop",
    sendNowBtn: "Send",
    unsupported:
      "Built-in speech recognition is not supported in this browser. Use Google Chrome or configure OPENAI_API_KEY for server Whisper.",
    micDenied:
      "Microphone access denied. Click the lock/mic icon in your browser address bar and allow microphone access.",
    noMic:
      "No microphone detected or it is busy in another app. Check your system audio settings.",
    networkBlocked:
      "Speech recognition network error: this browser (Edge / Brave / Opera / VPN) blocks Google's built-in speech endpoint. Open in Google Chrome or set OPENAI_API_KEY for Whisper.",
    browserClosed:
      "The browser closed the speech session immediately. Check microphone permissions or open in Google Chrome.",
    ttsOn: "AI voice readout ON (click to mute)",
    ttsOff: "Enable AI voice readout",
  },
};

function joinTextParts(...parts: string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ");
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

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

interface UseVoiceAssistantOptions {
  language: AppLanguage;
  currentText: string;
  onTextChange: (nextText: string) => void;
  onAutoSend?: (finalText: string) => void;
}

export function useVoiceAssistant({
  language,
  currentText,
  onTextChange,
  onAutoSend,
}: UseVoiceAssistantOptions) {
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const wantListeningRef = useRef(false);
  const sessionIdRef = useRef(0);
  const restartTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);

  const prefixTextRef = useRef("");
  const accumulatedFinalRef = useRef("");
  const sessionFinalRef = useRef("");
  const latestFullTextRef = useRef("");

  const sessionStartMsRef = useRef(0);
  const gotSpeechInSessionRef = useRef(false);
  const fastEndCountRef = useRef(0);
  const fallbackLangRef = useRef<string | null>(null);
  const whisperAvailableRef = useRef(false);
  const autoSendPendingRef = useRef(false);

  // Keep latest callbacks/values in refs so active sessions never get disturbed by re-renders
  const languageRef = useRef(language);
  const currentTextRef = useRef(currentText);
  const onTextChangeRef = useRef(onTextChange);
  const onAutoSendRef = useRef(onAutoSend);

  languageRef.current = language;
  currentTextRef.current = currentText;
  onTextChangeRef.current = onTextChange;
  onAutoSendRef.current = onAutoSend;

  // Check once whether server Whisper transcription is available as a fallback
  useEffect(() => {
    let active = true;
    fetch("/api/transcribe")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { available?: boolean } | null) => {
        if (active && data?.available) {
          whisperAvailableRef.current = true;
        }
      })
      .catch(() => {
        // Optional probe
      });
    return () => {
      active = false;
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  const releaseMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const startElapsedClock = useCallback(() => {
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
    }
    setElapsedSec(0);
    elapsedTimerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
  }, []);

  const startMediaRecorderFallback = useCallback(async () => {
    const copy = VOICE_COPY[languageRef.current];
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      wantListeningRef.current = false;
      clearTimers();
      setPhase("idle");
      setError(copy.unsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        releaseMediaStream();
        const shouldAutoSend = autoSendPendingRef.current;
        autoSendPendingRef.current = false;

        const blob = new Blob(recordedChunksRef.current, {
          type: mimeType || "audio/webm",
        });
        recordedChunksRef.current = [];

        if (blob.size < 400) {
          setPhase("idle");
          return;
        }

        setPhase("transcribing");
        try {
          const fd = new FormData();
          fd.append("audio", blob, "voice.webm");
          fd.append("language", languageRef.current);

          const res = await fetch("/api/transcribe", {
            method: "POST",
            body: fd,
          });
          const data = (await res.json()) as { text?: string; error?: string };
          if (!res.ok) {
            throw new Error(data.error || copy.networkBlocked);
          }
          const combined = joinTextParts(prefixTextRef.current, data.text || "");
          latestFullTextRef.current = combined;
          if (combined) {
            onTextChangeRef.current(combined);
            if (shouldAutoSend) {
              onAutoSendRef.current?.(combined);
            }
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : copy.networkBlocked);
        } finally {
          setPhase("idle");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setPhase("recording");
      startElapsedClock();
    } catch {
      wantListeningRef.current = false;
      clearTimers();
      releaseMediaStream();
      setPhase("idle");
      setError(copy.micDenied);
    }
  }, [clearTimers, releaseMediaStream, startElapsedClock]);

  const launchRecognitionSession = useCallback(() => {
    const SpeechCtor =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (!SpeechCtor) {
      if (whisperAvailableRef.current) {
        void startMediaRecorderFallback();
      } else {
        wantListeningRef.current = false;
        clearTimers();
        setPhase("idle");
        setError(VOICE_COPY[languageRef.current].unsupported);
      }
      return;
    }

    const mySessionId = ++sessionIdRef.current;
    gotSpeechInSessionRef.current = false;
    sessionFinalRef.current = "";
    sessionStartMsRef.current = Date.now();

    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const isMobileOrSafari =
      /Android|iPhone|iPad|iPod/i.test(ua) ||
      (/Safari/i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua));

    try {
      const recognition = new SpeechCtor();
      const targetLang =
        fallbackLangRef.current || SPEECH_LOCALE[languageRef.current];
      recognition.lang = targetLang;
      recognition.continuous = !isMobileOrSafari;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (mySessionId !== sessionIdRef.current) return;
        sessionStartMsRef.current = Date.now();
        setPhase("listening");
      };

      recognition.onresult = (event) => {
        if (mySessionId !== sessionIdRef.current) return;
        gotSpeechInSessionRef.current = true;
        fastEndCountRef.current = 0;

        let sessionFinal = "";
        let sessionInterim = "";

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const piece = result[0]?.transcript ?? "";
          if (result.isFinal) {
            sessionFinal = joinTextParts(sessionFinal, piece);
          } else {
            sessionInterim = joinTextParts(sessionInterim, piece);
          }
        }

        sessionFinalRef.current = sessionFinal;
        const combined = joinTextParts(
          prefixTextRef.current,
          accumulatedFinalRef.current,
          sessionFinal,
          sessionInterim
        );
        latestFullTextRef.current = combined;
        if (combined) {
          onTextChangeRef.current(combined);
        }
      };

      recognition.onerror = (event) => {
        if (mySessionId !== sessionIdRef.current) return;
        const copy = VOICE_COPY[languageRef.current];
        const code = event.error;

        // Silence timeout — keep listening cleanly!
        if (code === "no-speech") {
          return;
        }

        // Intentional stop or benign interruption
        if (code === "aborted") {
          if (!wantListeningRef.current) return;
          return;
        }

        // Fallback kk-KZ -> ru-RU if browser lacks Kazakh speech pack
        if (code === "language-not-supported" && targetLang !== "ru-RU") {
          fallbackLangRef.current = "ru-RU";
          return;
        }

        if (code === "not-allowed" || code === "service-not-allowed") {
          wantListeningRef.current = false;
          clearTimers();
          setPhase("idle");
          setError(copy.micDenied);
          return;
        }

        if (code === "audio-capture") {
          wantListeningRef.current = false;
          clearTimers();
          setPhase("idle");
          setError(copy.noMic);
          return;
        }

        if (code === "network") {
          // Edge / Brave / Opera / Yandex / VPN often block Google's Speech API.
          // If server Whisper is configured, seamlessly fall back to MediaRecorder!
          if (whisperAvailableRef.current) {
            try {
              recognition.abort();
            } catch {
              // Ignore
            }
            recognitionRef.current = null;
            void startMediaRecorderFallback();
            return;
          }
          wantListeningRef.current = false;
          clearTimers();
          setPhase("idle");
          setError(copy.networkBlocked);
          return;
        }

        wantListeningRef.current = false;
        clearTimers();
        setPhase("idle");
        setError(`${copy.browserClosed} (${code})`);
      };

      recognition.onend = () => {
        if (mySessionId !== sessionIdRef.current) return;

        if (sessionFinalRef.current) {
          accumulatedFinalRef.current = joinTextParts(
            accumulatedFinalRef.current,
            sessionFinalRef.current
          );
          sessionFinalRef.current = "";
        }

        if (!wantListeningRef.current) {
          clearTimers();
          setPhase("idle");
          return;
        }

        const sessionDurationMs = Date.now() - sessionStartMsRef.current;
        if (sessionDurationMs < 700 && !gotSpeechInSessionRef.current) {
          fastEndCountRef.current += 1;
          if (fastEndCountRef.current >= 3) {
            if (whisperAvailableRef.current) {
              recognitionRef.current = null;
              void startMediaRecorderFallback();
              return;
            }
            wantListeningRef.current = false;
            clearTimers();
            setPhase("idle");
            setError(VOICE_COPY[languageRef.current].browserClosed);
            return;
          }
        } else {
          fastEndCountRef.current = 0;
        }

        // Automatically keep listening until user explicitly clicks Stop
        restartTimerRef.current = window.setTimeout(() => {
          if (wantListeningRef.current) {
            launchRecognitionSession();
          }
        }, 180);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      if (whisperAvailableRef.current) {
        void startMediaRecorderFallback();
      } else {
        wantListeningRef.current = false;
        clearTimers();
        setPhase("idle");
        setError(VOICE_COPY[languageRef.current].unsupported);
      }
    }
  }, [clearTimers, startMediaRecorderFallback]);

  const stop = useCallback(
    (autoSend = false) => {
      wantListeningRef.current = false;
      clearTimers();

      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        autoSendPendingRef.current = autoSend;
        try {
          mediaRecorderRef.current.stop();
        } catch {
          releaseMediaStream();
          setPhase("idle");
        }
        return;
      }

      sessionIdRef.current += 1;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          try {
            recognitionRef.current.abort();
          } catch {
            // Ignore
          }
        }
        recognitionRef.current = null;
      }

      setPhase("idle");

      if (autoSend) {
        const finalToSend = (
          latestFullTextRef.current || currentTextRef.current
        ).trim();
        if (finalToSend) {
          onAutoSendRef.current?.(finalToSend);
        }
      }
    },
    [clearTimers, releaseMediaStream]
  );

  const start = useCallback(() => {
    setError(null);
    stopAiSpeech();

    // Clean any lingering previous recognition instance
    if (recognitionRef.current) {
      sessionIdRef.current += 1;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    wantListeningRef.current = true;
    prefixTextRef.current = currentTextRef.current.trim();
    accumulatedFinalRef.current = "";
    sessionFinalRef.current = "";
    latestFullTextRef.current = prefixTextRef.current;
    fastEndCountRef.current = 0;
    fallbackLangRef.current = null;
    autoSendPendingRef.current = false;

    setPhase("listening");
    startElapsedClock();
    launchRecognitionSession();
  }, [launchRecognitionSession, startElapsedClock]);

  const toggle = useCallback(() => {
    if (phase === "transcribing") return;
    if (phase === "idle") {
      start();
    } else {
      stop(false);
    }
  }, [phase, start, stop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      sessionIdRef.current += 1;
      clearTimers();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      releaseMediaStream();
    };
  }, [clearTimers, releaseMediaStream]);

  return {
    phase,
    isActive: phase === "listening" || phase === "recording",
    isTranscribing: phase === "transcribing",
    elapsedSec,
    error,
    clearError: () => setError(null),
    start,
    stop,
    toggle,
  };
}

interface VoiceMicButtonProps {
  language: AppLanguage;
  phase: VoicePhase;
  disabled?: boolean;
  onToggle: () => void;
}

export function VoiceMicButton({
  language,
  phase,
  disabled = false,
  onToggle,
}: VoiceMicButtonProps) {
  const copy = VOICE_COPY[language];
  const active = phase === "listening" || phase === "recording";
  const busy = phase === "transcribing";

  return (
    <button
      type="button"
      disabled={disabled || busy}
      onClick={onToggle}
      title={active ? copy.stopMic : copy.startMic}
      aria-label={active ? copy.stopMic : copy.startMic}
      className={`p-2.5 rounded-lg border transition-all shrink-0 inline-flex items-center justify-center ${
        active
          ? "bg-red-600 text-white border-red-600 shadow-sm ring-2 ring-red-500/30"
          : busy
          ? "bg-navy-100 text-navy-800 border-navy-200"
          : "bg-white text-navy-800 border-graphite-300 hover:bg-navy-50 hover:border-navy-400"
      } disabled:opacity-50`}
    >
      {busy ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : active ? (
        <MicOff className="w-4 h-4" />
      ) : (
        <Mic className="w-4 h-4" />
      )}
    </button>
  );
}

interface VoiceStatusBarProps {
  language: AppLanguage;
  phase: VoicePhase;
  elapsedSec: number;
  error: string | null;
  canSend: boolean;
  onStop: () => void;
  onStopAndSend: () => void;
  onClearError: () => void;
}

export function VoiceStatusBar({
  language,
  phase,
  elapsedSec,
  error,
  canSend,
  onStop,
  onStopAndSend,
  onClearError,
}: VoiceStatusBarProps) {
  const copy = VOICE_COPY[language];

  if (phase === "listening" || phase === "recording") {
    return (
      <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 text-red-800 font-semibold min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600" />
          </span>
          <span className="truncate">
            {phase === "recording" ? copy.recording : copy.listening}
          </span>
          <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-red-100 text-red-900 shrink-0">
            {formatDuration(elapsedSec)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-red-300 text-red-700 hover:bg-red-100 font-semibold transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>{copy.stopBtn}</span>
          </button>
          {(canSend || phase === "recording") && (
            <button
              type="button"
              onClick={onStopAndSend}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-navy-900 text-white hover:bg-navy-800 font-semibold transition-colors"
            >
              <Send className="w-3 h-3" />
              <span>{copy.sendNowBtn}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase === "transcribing") {
    return (
      <div className="px-3 py-2 rounded-lg bg-navy-50 border border-navy-200 flex items-center gap-2 text-[11px] font-semibold text-navy-900">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-navy-700" />
        <span>{copy.transcribing}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-2.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start justify-between gap-2 leading-snug">
        <span>{error}</span>
        <button
          type="button"
          onClick={onClearError}
          className="text-amber-700 hover:text-amber-950 font-bold px-1 shrink-0"
        >
          ×
        </button>
      </div>
    );
  }

  return null;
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
