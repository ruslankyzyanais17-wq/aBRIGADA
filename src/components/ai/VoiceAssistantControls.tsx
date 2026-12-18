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
  concatFloat32Arrays,
  downsampleTo16k,
  encodePcmToWavBlob,
  isLocalWhisperReady,
  preloadLocalWhisper,
  subscribeWhisperState,
  transcribePcmWithLocalWhisper,
  trimAndNormalizeSpeech,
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

const PREFER_LOCAL_RECORDER_KEY = "abrigada_voice_prefer_local_v3";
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
    livePlaceholder: string;
    liveCaptionLabel: string;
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
    startMic: "Голосовой ввод в реальном времени",
    stopMic: "Остановить запись голоса",
    listening: "Слушаю в реальном времени...",
    recording: "Живой голосовой ввод...",
    transcribing: "Завершаю расшифровку...",
    livePlaceholder: "Говорите — текст будет появляться здесь в реальном времени...",
    liveCaptionLabel: "Распознаётся сейчас",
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
    startMic: "Нақты уақыттағы дауыспен енгізу",
    stopMic: "Дауыс жазуды тоқтату",
    listening: "Нақты уақытта тыңдап тұрмын...",
    recording: "Тікелей дауыстық енгізу...",
    transcribing: "Мәтінді аяқтауда...",
    livePlaceholder: "Сөйлеңіз — мәтін осында нақты уақытта шығады...",
    liveCaptionLabel: "Қазір танылуда",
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
    startMic: "Real-time voice input",
    stopMic: "Stop voice recording",
    listening: "Listening live...",
    recording: "Live voice streaming...",
    transcribing: "Finalizing transcript...",
    livePlaceholder: "Speak now — your words will appear here live...",
    liveCaptionLabel: "Live transcript",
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
    // Ignore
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
    // Ignore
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
  const [engineLabel, setEngineLabel] = useState<string>("Live Speech");
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveFinalText, setLiveFinalText] = useState("");
  const [liveInterimText, setLiveInterimText] = useState("");
  const [whisperProfile, setWhisperProfileState] =
    useState<WhisperModelProfile>("small");
  const [usingCloudStt, setUsingCloudStt] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Real-time 16kHz PCM audio streaming refs
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const pcmAudioCtxRef = useRef<AudioContext | null>(null);
  const pcmProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const pcmTotalSamplesRef = useRef(0);
  const pcmHadSpeechRef = useRef(false);
  const pcmLastSpeechMsRef = useRef(0);
  const pcmLastSentSamplesRef = useRef(0);
  const pcmLoopTimerRef = useRef<number | null>(null);
  const pcmInFlightRef = useRef(false);
  const pcmStreamIdRef = useRef(0);
  const pcmActiveRef = useRef(false);

  const wantListeningRef = useRef(false);
  const sessionIdRef = useRef(0);
  const restartTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);

  const prefixTextRef = useRef("");
  const accumulatedFinalRef = useRef("");
  const sessionFinalRef = useRef("");
  const latestInterimRef = useRef("");
  const latestFullTextRef = useRef("");

  const sessionStartMsRef = useRef(0);
  const gotSpeechInSessionRef = useRef(false);
  const fastEndCountRef = useRef(0);
  const fallbackLangRef = useRef<string | null>(null);
  const serverCloudSttRef = useRef(false);
  const whisperProfileRef = useRef<WhisperModelProfile>("small");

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
      next === "turbo"
        ? "Whisper Large v3 Turbo • Live"
        : "Whisper Small (244M) • Live"
    );
    try {
      window.localStorage.setItem(WHISPER_PROFILE_KEY, next);
    } catch {
      // Ignore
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
        .catch(() => {});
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
    if (pcmLoopTimerRef.current !== null) {
      window.clearInterval(pcmLoopTimerRef.current);
      pcmLoopTimerRef.current = null;
    }
  }, []);

  const releasePcmPipeline = useCallback(() => {
    pcmActiveRef.current = false;
    if (pcmLoopTimerRef.current !== null) {
      window.clearInterval(pcmLoopTimerRef.current);
      pcmLoopTimerRef.current = null;
    }
    if (pcmProcessorRef.current) {
      pcmProcessorRef.current.onaudioprocess = null;
      try {
        pcmProcessorRef.current.disconnect();
      } catch {
        // Ignore
      }
      pcmProcessorRef.current = null;
    }
    if (pcmAudioCtxRef.current) {
      pcmAudioCtxRef.current.close().catch(() => {});
      pcmAudioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setAudioLevel(0);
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

  const pushLiveTranscript = useCallback(
    (finalPart: string, interimPart: string) => {
      setLiveFinalText(finalPart);
      setLiveInterimText(interimPart);
      latestInterimRef.current = interimPart;
      const combined = joinTextParts(
        prefixTextRef.current,
        finalPart,
        interimPart
      );
      latestFullTextRef.current = combined;
      if (combined) {
        onTextChangeRef.current(combined);
      }
    },
    []
  );

  const transcribePcmChunk = useCallback(
    async (pcm16k: Float32Array): Promise<string> => {
      const normalized = trimAndNormalizeSpeech(pcm16k, 16000);
      if (!normalized) return "";

      if (serverCloudSttRef.current) {
        const wavBlob = encodePcmToWavBlob(normalized, 16000);
        const fd = new FormData();
        fd.append("audio", wavBlob, "live.wav");
        fd.append("language", languageRef.current);

        const res = await fetch("/api/transcribe", {
          method: "POST",
          headers: getOpenAiHeaders(),
          body: fd,
        });
        const data = (await res.json()) as { text?: string; error?: string };
        if (!res.ok) {
          throw new Error(
            data.error || VOICE_COPY[languageRef.current].transcribeFailed
          );
        }
        return (data.text || "").trim();
      }

      return (
        await transcribePcmWithLocalWhisper(
          normalized,
          languageRef.current,
          whisperProfileRef.current
        )
      ).trim();
    },
    []
  );

  /**
   * Real-time rolling PCM speech engine:
   * - Captures continuous 16kHz high-pass-filtered PCM audio
   * - Runs sub-second VAD + rolling live transcription so words appear LIVE while speaking
   * - Commits phrases on natural micro-pauses (~650ms) so long sentences stay fast and clean
   */
  const startLivePcmStreaming = useCallback(async () => {
    const copy = VOICE_COPY[languageRef.current];
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      wantListeningRef.current = false;
      clearTimers();
      setPhase("idle");
      setError(copy.unsupported);
      return;
    }

    if (!serverCloudSttRef.current) {
      preloadLocalWhisper(whisperProfileRef.current);
      setEngineLabel(
        whisperProfileRef.current === "turbo"
          ? "Whisper Large v3 Turbo • Live"
          : "Whisper Small (244M) • Live"
      );
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const highpass = ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 80;

      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;

      pcmChunksRef.current = [];
      pcmTotalSamplesRef.current = 0;
      pcmHadSpeechRef.current = false;
      pcmLastSpeechMsRef.current = 0;
      pcmLastSentSamplesRef.current = 0;
      pcmInFlightRef.current = false;
      pcmActiveRef.current = true;
      const myStreamId = ++pcmStreamIdRef.current;

      processor.onaudioprocess = (ev) => {
        if (!pcmActiveRef.current || myStreamId !== pcmStreamIdRef.current) {
          return;
        }
        const input = ev.inputBuffer.getChannelData(0);
        let sumSq = 0;
        for (let i = 0; i < input.length; i += 1) {
          sumSq += input[i] * input[i];
        }
        const rms = Math.sqrt(sumSq / input.length);
        setAudioLevel(Math.min(1, rms * 6.0));

        const chunk16k = downsampleTo16k(input, ctx.sampleRate);
        pcmChunksRef.current.push(chunk16k);
        pcmTotalSamplesRef.current += chunk16k.length;

        if (rms > 0.013) {
          pcmHadSpeechRef.current = true;
          pcmLastSpeechMsRef.current = Date.now();
        }
      };

      source.connect(highpass);
      highpass.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);

      mediaStreamRef.current = stream;
      pcmAudioCtxRef.current = ctx;
      pcmProcessorRef.current = processor;

      setError(null);
      setPhase("recording");
      startElapsedClock();

      // Rolling live transcription tick every 550ms!
      pcmLoopTimerRef.current = window.setInterval(async () => {
        if (
          !pcmActiveRef.current ||
          myStreamId !== pcmStreamIdRef.current ||
          pcmInFlightRef.current
        ) {
          return;
        }

        if (!pcmHadSpeechRef.current || pcmTotalSamplesRef.current < 4800) {
          return;
        }

        // Wait until local Whisper finishes first-time download before starting live ticks
        if (
          !serverCloudSttRef.current &&
          !isLocalWhisperReady(whisperProfileRef.current)
        ) {
          return;
        }

        const now = Date.now();
        const silenceMs = now - pcmLastSpeechMsRef.current;
        const durationSec = pcmTotalSamplesRef.current / 16000;
        const newSamples =
          pcmTotalSamplesRef.current - pcmLastSentSamplesRef.current;

        const isPhraseComplete = silenceMs >= 680 || durationSec >= 9.5;
        const minNewSamplesForLive = serverCloudSttRef.current ? 11200 : 19200; // 0.7s cloud / 1.2s local

        if (!isPhraseComplete && newSamples < minNewSamplesForLive) {
          return;
        }

        const snapshot = concatFloat32Arrays(pcmChunksRef.current);
        pcmLastSentSamplesRef.current = snapshot.length;

        if (isPhraseComplete) {
          // Freeze current phrase buffer and immediately start collecting next phrase!
          pcmChunksRef.current = [];
          pcmTotalSamplesRef.current = 0;
          pcmHadSpeechRef.current = false;
          pcmLastSentSamplesRef.current = 0;
        }

        pcmInFlightRef.current = true;
        try {
          const text = await transcribePcmChunk(snapshot);
          if (myStreamId !== pcmStreamIdRef.current) return;

          if (text) {
            if (isPhraseComplete) {
              accumulatedFinalRef.current = joinTextParts(
                accumulatedFinalRef.current,
                text
              );
              pushLiveTranscript(accumulatedFinalRef.current, "");
            } else {
              pushLiveTranscript(accumulatedFinalRef.current, text);
            }
          } else if (isPhraseComplete) {
            pushLiveTranscript(accumulatedFinalRef.current, "");
          }
        } catch (err) {
          if (myStreamId === pcmStreamIdRef.current && !pcmActiveRef.current) {
            setError(
              err instanceof Error
                ? err.message
                : VOICE_COPY[languageRef.current].transcribeFailed
            );
          }
        } finally {
          pcmInFlightRef.current = false;
        }
      }, 550);
    } catch (err) {
      wantListeningRef.current = false;
      clearTimers();
      releasePcmPipeline();
      setPhase("idle");
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError(copy.noMic);
      } else {
        setError(copy.micDenied);
      }
    }
  }, [
    clearTimers,
    pushLiveTranscript,
    releasePcmPipeline,
    startElapsedClock,
    transcribePcmChunk,
  ]);

  const launchRecognitionSession = useCallback(() => {
    // If cloud STT (OpenAI GPT-4o Transcribe / Groq Large v3 / Deepgram) is configured,
    // use our real-time live PCM streaming directly for maximum accuracy & speed!
    if (serverCloudSttRef.current || getPreferLocalRecorder()) {
      void startLivePcmStreaming();
      return;
    }

    const SpeechCtor =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (!SpeechCtor) {
      setPreferLocalRecorder();
      void startLivePcmStreaming();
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
        setEngineLabel("Live Speech • <0.1s");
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
        const totalFinal = joinTextParts(
          accumulatedFinalRef.current,
          sessionFinal
        );
        pushLiveTranscript(totalFinal, sessionInterim);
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

        // Network / service blocked -> seamlessly switch to Real-Time Live PCM Engine!
        sessionIdRef.current += 1;
        setPreferLocalRecorder();
        try {
          recognition.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
        void startLivePcmStreaming();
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
            void startLivePcmStreaming();
            return;
          }
        } else {
          fastEndCountRef.current = 0;
        }

        restartTimerRef.current = window.setTimeout(() => {
          if (wantListeningRef.current) {
            launchRecognitionSession();
          }
        }, 160);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setPreferLocalRecorder();
      void startLivePcmStreaming();
    }
  }, [clearTimers, pushLiveTranscript, startLivePcmStreaming]);

  const stop = useCallback(
    async (autoSend = false) => {
      wantListeningRef.current = false;
      clearTimers();

      // If real-time PCM streaming is active, flush the remaining speech tail cleanly
      if (pcmActiveRef.current) {
        const remainingSamples = concatFloat32Arrays(pcmChunksRef.current);
        const hadSpeech = pcmHadSpeechRef.current;
        pcmChunksRef.current = [];
        pcmTotalSamplesRef.current = 0;
        pcmHadSpeechRef.current = false;
        pcmStreamIdRef.current += 1; // Cancel any stale interim callback
        releasePcmPipeline();

        let finalSpoken = accumulatedFinalRef.current;

        if (hadSpeech && remainingSamples.length >= 2400) {
          setPhase("transcribing");
          try {
            const tail = await transcribePcmChunk(remainingSamples);
            if (tail) {
              finalSpoken = joinTextParts(finalSpoken, tail);
            } else if (latestInterimRef.current) {
              finalSpoken = joinTextParts(finalSpoken, latestInterimRef.current);
            }
          } catch (err) {
            if (!finalSpoken && !latestInterimRef.current) {
              setError(
                err instanceof Error
                  ? err.message
                  : VOICE_COPY[languageRef.current].transcribeFailed
              );
            } else if (latestInterimRef.current) {
              finalSpoken = joinTextParts(finalSpoken, latestInterimRef.current);
            }
          }
        } else if (latestInterimRef.current) {
          finalSpoken = joinTextParts(finalSpoken, latestInterimRef.current);
        }

        accumulatedFinalRef.current = finalSpoken;
        const combined = joinTextParts(prefixTextRef.current, finalSpoken);
        latestFullTextRef.current = combined;
        setLiveFinalText("");
        setLiveInterimText("");
        setPhase("idle");

        if (combined) {
          onTextChangeRef.current(combined);
          if (autoSend) {
            onAutoSendRef.current?.(combined);
          }
        } else if (!error) {
          setError(VOICE_COPY[languageRef.current].emptySpeech);
        }
        return;
      }

      // Browser SpeechRecognition stop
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

      setLiveFinalText("");
      setLiveInterimText("");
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
    [clearTimers, error, releasePcmPipeline, transcribePcmChunk]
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
    latestInterimRef.current = "";
    latestFullTextRef.current = prefixTextRef.current;
    fastEndCountRef.current = 0;
    fallbackLangRef.current = null;
    setLiveFinalText("");
    setLiveInterimText("");

    const immediatePcm =
      serverCloudSttRef.current || getPreferLocalRecorder();
    setPhase(immediatePcm ? "recording" : "listening");
    startElapsedClock();
    launchRecognitionSession();
  }, [launchRecognitionSession, startElapsedClock]);

  const toggle = useCallback(() => {
    if (phase === "transcribing") return;
    if (phase === "idle") {
      start();
    } else {
      void stop(false);
    }
  }, [phase, start, stop]);

  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      sessionIdRef.current += 1;
      pcmStreamIdRef.current += 1;
      clearTimers();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore
      }
      releasePcmPipeline();
    };
  }, [clearTimers, releasePcmPipeline]);

  return {
    phase,
    isActive: phase === "listening" || phase === "recording",
    isTranscribing: phase === "transcribing",
    elapsedSec,
    modelProgress,
    engineLabel,
    audioLevel,
    liveFinalText,
    liveInterimText,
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
  liveFinalText?: string;
  liveInterimText?: string;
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
  liveFinalText = "",
  liveInterimText = "",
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
    const hasLiveWords = Boolean(liveFinalText || liveInterimText);

    return (
      <div className="px-3 py-2.5 rounded-xl bg-red-50/90 border border-red-200 space-y-2 text-[11px] shadow-sm">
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

        {/* Live Real-Time Spoken Text Preview Box */}
        <div className="rounded-lg bg-white border border-red-200/80 px-2.5 py-2 min-h-[38px] text-xs leading-relaxed">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-700/80">
              {copy.liveCaptionLabel}
            </span>
            <span className="text-[10px] font-medium text-graphite-500 truncate">
              {engineLabel || "Live Speech"}
            </span>
          </div>
          {hasLiveWords ? (
            <p className="text-graphite-900 break-words">
              {liveFinalText && (
                <span className="font-medium text-navy-950">
                  {liveFinalText}{" "}
                </span>
              )}
              {liveInterimText && (
                <span className="text-navy-700 italic">{liveInterimText}</span>
              )}
              <span className="inline-block w-1.5 h-3.5 bg-red-500 ml-0.5 align-middle animate-pulse" />
            </p>
          ) : (
            <p className="text-graphite-400 italic text-[11px]">
              {copy.livePlaceholder}
            </p>
          )}
        </div>

        {phase === "recording" && !usingCloudStt && onChangeWhisperProfile && (
          <div className="flex items-center justify-end gap-1 text-[10px]">
            <div className="inline-flex items-center gap-1 bg-white/90 rounded p-0.5 border border-red-200">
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
