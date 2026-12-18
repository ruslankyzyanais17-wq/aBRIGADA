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
import {
  WhisperModelProfile,
  preloadLocalWhisper,
  subscribeWhisperState,
  transcribeWithLocalWhisper,
} from "@/lib/localWhisper";
import {
  getOpenAiHeaders,
  subscribeOpenAiConfig,
} from "@/lib/openaiClient";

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

const PREFER_LOCAL_RECORDER_KEY = "abrigada_voice_prefer_local_v2";
const WHISPER_PROFILE_KEY = "abrigada_whisper_profile_v1";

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
    loadingModelPrefix: string;
    stopBtn: string;
    sendNowBtn: string;
    profileSmall: string;
    profileTurbo: string;
    unsupported: string;
    micDenied: string;
    noMic: string;
    emptySpeech: string;
    transcribeFailed: string;
    ttsOn: string;
    ttsOff: string;
  }
> = {
  ru: {
    startMic: "Голосовой ввод (надиктуйте промпт)",
    stopMic: "Остановить запись голоса",
    listening: "Слушаю... Говорите в микрофон",
    recording: "Запись голоса... Говорите чётко, затем «Стоп» или «Отправить»",
    transcribing: "Распознаю речь...",
    loadingModelPrefix: "Загрузка нейросети речи",
    stopBtn: "Стоп",
    sendNowBtn: "Отправить",
    profileSmall: "Small 244M",
    profileTurbo: "Large v3 Turbo",
    unsupported:
      "Ваш браузер не поддерживает доступ к микрофону. Откройте сайт по HTTPS в современном браузере.",
    micDenied:
      "Доступ к микрофону запрещён. Нажмите на значок замка/микрофона в адресной строке браузера и разрешите микрофон.",
    noMic:
      "Микрофон не обнаружен или занят другой программой. Проверьте подключение микрофона в настройках системы.",
    emptySpeech:
      "Речь не распознана (слишком тихо или пустая запись). Попробуйте говорить чуть громче и ближе к микрофону.",
    transcribeFailed:
      "Не удалось распознать аудиозапись. Повторите попытку.",
    ttsOn: "Озвучка ответов ИИ включена (нажмите чтобы выключить)",
    ttsOff: "Включить голосовую озвучку ответов ИИ",
  },
  kz: {
    startMic: "Дауыспен енгізу (промптты айтыңыз)",
    stopMic: "Дауыс жазуды тоқтату",
    listening: "Тыңдап тұрмын... Микрофонға айтыңыз",
    recording: "Дауыс жазылуда... Анық айтып «Тоқтату» немесе «Жіберу» басыңыз",
    transcribing: "Дауыс танылуда...",
    loadingModelPrefix: "Сөйлеу нейрожелісін жүктеу",
    stopBtn: "Тоқтату",
    sendNowBtn: "Жіберу",
    profileSmall: "Small 244M",
    profileTurbo: "Large v3 Turbo",
    unsupported:
      "Браузеріңіз микрофонды қолдамайды. Сайтты HTTPS арқылы заманауи браузерде ашыңыз.",
    micDenied:
      "Микрофонға рұқсат жоқ. Браузердің мекенжай жолағындағы микрофон белгішесін басып, рұқсат беріңіз.",
    noMic:
      "Микрофон табылмады немесе басқа бағдарлама пайдаланып жатыр. Жүйе баптауларын тексеріңіз.",
    emptySpeech:
      "Дауыс естілмеді. Микрофонға жақынырақ әрі анығырақ айтып көріңіз.",
    transcribeFailed: "Аудиожазбаны тану сәтсіз аяқталды. Қайта көріңіз.",
    ttsOn: "AI жауаптарын дауыстап оқу қосулы",
    ttsOff: "AI жауаптарын дауыстап оқуды қосу",
  },
  en: {
    startMic: "Voice input (speak your prompt)",
    stopMic: "Stop voice recording",
    listening: "Listening... Speak into your microphone",
    recording: "Recording voice... Speak clearly, then click Stop or Send",
    transcribing: "Transcribing speech...",
    loadingModelPrefix: "Loading speech AI model",
    stopBtn: "Stop",
    sendNowBtn: "Send",
    profileSmall: "Small 244M",
    profileTurbo: "Large v3 Turbo",
    unsupported:
      "Your browser does not support microphone capture. Please open the app over HTTPS in a modern browser.",
    micDenied:
      "Microphone access denied. Click the lock/mic icon in your browser address bar and allow microphone access.",
    noMic:
      "No microphone detected or it is busy in another app. Check your system audio settings.",
    emptySpeech:
      "No speech detected (recording too quiet or empty). Please speak closer to the microphone.",
    transcribeFailed:
      "Failed to transcribe the audio recording. Please try again.",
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

function getPreferLocalRecorder(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(PREFER_LOCAL_RECORDER_KEY) === "1";
  } catch {
    return false;
  }
}

function setPreferLocalRecorder(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PREFER_LOCAL_RECORDER_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

function loadSavedWhisperProfile(): WhisperModelProfile {
  if (typeof window === "undefined") return "small";
  try {
    return window.localStorage.getItem(WHISPER_PROFILE_KEY) === "turbo"
      ? "turbo"
      : "small";
  } catch {
    return "small";
  }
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
  const [modelProgress, setModelProgress] = useState<number | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>("Whisper Small (244M)");
  const [audioLevel, setAudioLevel] = useState(0);
  const [whisperProfile, setWhisperProfileState] =
    useState<WhisperModelProfile>("small");
  const [usingCloudStt, setUsingCloudStt] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const meterAudioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number | null>(null);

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
  const serverCloudSttRef = useRef(false);
  const whisperProfileRef = useRef<WhisperModelProfile>("small");
  const autoSendPendingRef = useRef(false);

  const languageRef = useRef(language);
  const currentTextRef = useRef(currentText);
  const onTextChangeRef = useRef(onTextChange);
  const onAutoSendRef = useRef(onAutoSend);

  languageRef.current = language;
  currentTextRef.current = currentText;
  onTextChangeRef.current = onTextChange;
  onAutoSendRef.current = onAutoSend;

  useEffect(() => {
    const saved = loadSavedWhisperProfile();
    whisperProfileRef.current = saved;
    setWhisperProfileState(saved);
  }, []);

  const setWhisperProfile = useCallback((next: WhisperModelProfile) => {
    whisperProfileRef.current = next;
    setWhisperProfileState(next);
    setEngineLabel(
      next === "turbo" ? "Whisper Large v3 Turbo" : "Whisper Small (244M)"
    );
    try {
      window.localStorage.setItem(WHISPER_PROFILE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    preloadLocalWhisper(next);
  }, []);

  useEffect(() => {
    return subscribeWhisperState((state) => {
      setModelProgress(state.progress);
      if (state.modelLabel && !serverCloudSttRef.current) {
        setEngineLabel(state.modelLabel);
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    const probeCloudStt = () => {
      fetch("/api/transcribe", { headers: getOpenAiHeaders() })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { available?: boolean; label?: string } | null) => {
          if (!active) return;
          if (data?.available) {
            serverCloudSttRef.current = true;
            setUsingCloudStt(true);
            if (data.label) setEngineLabel(data.label);
          } else {
            serverCloudSttRef.current = false;
            setUsingCloudStt(false);
          }
        })
        .catch(() => {
          // Optional probe
        });
    };
    probeCloudStt();
    const unsub = subscribeOpenAiConfig(probeCloudStt);
    return () => {
      active = false;
      unsub();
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

  const stopAudioMeter = useCallback(() => {
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (meterAudioCtxRef.current) {
      meterAudioCtxRef.current.close().catch(() => {});
      meterAudioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const releaseMediaStream = useCallback(() => {
    stopAudioMeter();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, [stopAudioMeter]);

  const startElapsedClock = useCallback(() => {
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
    }
    setElapsedSec(0);
    elapsedTimerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
  }, []);

  const startAudioMeter = useCallback(
    (stream: MediaStream) => {
      stopAudioMeter();
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        meterAudioCtxRef.current = ctx;

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          setAudioLevel(Math.min(1, rms * 5.5));
          meterRafRef.current = window.requestAnimationFrame(tick);
        };
        meterRafRef.current = window.requestAnimationFrame(tick);
      } catch {
        // Optional meter
      }
    },
    [stopAudioMeter]
  );

  const startUniversalRecorder = useCallback(async () => {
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

    // Start downloading / warming up local Whisper Small/Turbo while user speaks
    if (!serverCloudSttRef.current) {
      preloadLocalWhisper(whisperProfileRef.current);
    }

    try {
      // Studio speech capture constraints: echo cancel + noise suppression + auto gain
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 16000,
        },
      });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];
      startAudioMeter(stream);

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 128000 })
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

        if (blob.size < 300) {
          setPhase("idle");
          setError(VOICE_COPY[languageRef.current].emptySpeech);
          return;
        }

        setPhase("transcribing");
        try {
          let recognized = "";

          if (serverCloudSttRef.current) {
            const fd = new FormData();
            fd.append("audio", blob, "voice.webm");
            fd.append("language", languageRef.current);

            const res = await fetch("/api/transcribe", {
              method: "POST",
              headers: getOpenAiHeaders(),
              body: fd,
            });
            const data = (await res.json()) as {
              text?: string;
              error?: string;
            };
            if (!res.ok) {
              throw new Error(
                data.error || VOICE_COPY[languageRef.current].transcribeFailed
              );
            }
            recognized = (data.text || "").trim();
          } else {
            // High-accuracy in-browser Whisper Small (244M) / Large v3 Turbo (809M)
            recognized = (
              await transcribeWithLocalWhisper(
                blob,
                languageRef.current,
                whisperProfileRef.current
              )
            ).trim();
          }

          if (!recognized) {
            setError(VOICE_COPY[languageRef.current].emptySpeech);
          } else {
            const combined = joinTextParts(prefixTextRef.current, recognized);
            latestFullTextRef.current = combined;
            onTextChangeRef.current(combined);
            if (shouldAutoSend) {
              onAutoSendRef.current?.(combined);
            }
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : VOICE_COPY[languageRef.current].transcribeFailed
          );
        } finally {
          setPhase("idle");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setError(null);
      setPhase("recording");
      startElapsedClock();
    } catch (err) {
      wantListeningRef.current = false;
      clearTimers();
      releaseMediaStream();
      setPhase("idle");
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError(copy.noMic);
      } else {
        setError(copy.micDenied);
      }
    }
  }, [clearTimers, releaseMediaStream, startAudioMeter, startElapsedClock]);

  const launchRecognitionSession = useCallback(() => {
    // Prefer cloud STT (Groq Large v3 / Deepgram / OpenAI) immediately when available
    if (serverCloudSttRef.current || getPreferLocalRecorder()) {
      void startUniversalRecorder();
      return;
    }

    const SpeechCtor =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (!SpeechCtor) {
      setPreferLocalRecorder();
      void startUniversalRecorder();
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

        if (code === "no-speech" || code === "aborted") {
          return;
        }

        if (code === "language-not-supported" && targetLang !== "ru-RU") {
          fallbackLangRef.current = "ru-RU";
          return;
        }

        if (code === "not-allowed") {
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

        sessionIdRef.current += 1;
        setPreferLocalRecorder();
        try {
          recognition.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
        void startUniversalRecorder();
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
          if (fastEndCountRef.current >= 2) {
            sessionIdRef.current += 1;
            setPreferLocalRecorder();
            recognitionRef.current = null;
            void startUniversalRecorder();
            return;
          }
        } else {
          fastEndCountRef.current = 0;
        }

        restartTimerRef.current = window.setTimeout(() => {
          if (wantListeningRef.current) {
            launchRecognitionSession();
          }
        }, 180);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setPreferLocalRecorder();
      void startUniversalRecorder();
    }
  }, [clearTimers, startUniversalRecorder]);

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

    const immediateRecorder =
      serverCloudSttRef.current || getPreferLocalRecorder();
    setPhase(immediateRecorder ? "recording" : "listening");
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
    modelProgress,
    engineLabel,
    audioLevel,
    whisperProfile,
    usingCloudStt,
    setWhisperProfile,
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
  modelProgress?: number | null;
  engineLabel?: string;
  audioLevel?: number;
  whisperProfile?: WhisperModelProfile;
  usingCloudStt?: boolean;
  onChangeWhisperProfile?: (profile: WhisperModelProfile) => void;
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
  modelProgress = null,
  engineLabel,
  audioLevel = 0,
  whisperProfile = "small",
  usingCloudStt = false,
  onChangeWhisperProfile,
  error,
  canSend,
  onStop,
  onStopAndSend,
  onClearError,
}: VoiceStatusBarProps) {
  const copy = VOICE_COPY[language];

  if (phase === "listening" || phase === "recording") {
    const barMultipliers = [0.45, 0.85, 1.0, 0.75, 0.5];
    return (
      <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 space-y-1.5 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-red-800 font-semibold min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600" />
            </span>

            {phase === "recording" && (
              <span
                className="inline-flex items-end gap-0.5 h-3.5 shrink-0"
                aria-hidden="true"
              >
                {barMultipliers.map((mult, idx) => {
                  const pct = Math.max(
                    22,
                    Math.min(100, Math.round((0.18 + audioLevel * mult) * 100))
                  );
                  return (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-red-600 transition-all duration-75"
                      style={{ height: `${pct}%` }}
                    />
                  );
                })}
              </span>
            )}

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

        {phase === "recording" && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-red-700/90">
            <span className="font-medium truncate">
              {engineLabel || "Whisper Small (244M)"}
            </span>
            {!usingCloudStt && onChangeWhisperProfile && (
              <div className="inline-flex items-center gap-1 bg-white/80 rounded p-0.5 border border-red-200">
                <button
                  type="button"
                  onClick={() => onChangeWhisperProfile("small")}
                  className={`px-1.5 py-0.5 rounded font-semibold transition-colors ${
                    whisperProfile === "small"
                      ? "bg-navy-900 text-white"
                      : "text-graphite-600 hover:text-navy-900"
                  }`}
                >
                  {copy.profileSmall}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeWhisperProfile("turbo")}
                  className={`px-1.5 py-0.5 rounded font-semibold transition-colors ${
                    whisperProfile === "turbo"
                      ? "bg-navy-900 text-white"
                      : "text-graphite-600 hover:text-navy-900"
                  }`}
                >
                  {copy.profileTurbo}
                </button>
              </div>
            )}
          </div>
        )}

        {modelProgress !== null && (
          <div className="flex items-center gap-2 text-[10.5px] text-red-700">
            <span className="shrink-0">
              {copy.loadingModelPrefix}: {modelProgress}%
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-red-200 overflow-hidden">
              <div
                className="h-full bg-red-600 transition-all duration-200"
                style={{ width: `${modelProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === "transcribing") {
    return (
      <div className="px-3 py-2 rounded-lg bg-navy-50 border border-navy-200 space-y-1.5 text-[11px] font-semibold text-navy-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-navy-700 shrink-0" />
            <span>
              {modelProgress !== null
                ? `${copy.loadingModelPrefix} (${modelProgress}%)...`
                : copy.transcribing}
            </span>
          </div>
          {engineLabel && (
            <span className="text-[10px] font-medium text-navy-700">
              {engineLabel}
            </span>
          )}
        </div>
        {modelProgress !== null && (
          <div className="w-full h-1.5 rounded-full bg-navy-200 overflow-hidden">
            <div
              className="h-full bg-navy-800 transition-all duration-200"
              style={{ width: `${modelProgress}%` }}
            />
          </div>
        )}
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
