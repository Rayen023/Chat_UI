import { Loader2, Mic, MicOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { COMMON_UI_COPY } from "../copy";
import type { Language } from "./LanguageToggle";

const MAX_VOICE_SECONDS = 60;
const VAD_SAMPLE_RATE = 16000;
const MAX_VOICE_SAMPLES = MAX_VOICE_SECONDS * VAD_SAMPLE_RATE;

const VAD_PRELOAD_FILES = [
  "silero_vad_legacy.onnx",
  "vad.worklet.bundle.min.js",
  "ort-wasm-simd-threaded.jsep.mjs",
  "ort-wasm-simd-threaded.jsep.wasm",
];

let vadPreloadPromise: Promise<void> | null = null;

export function preloadVoiceAssets(basePath = "/vad/"): void {
  if (typeof window === "undefined" || vadPreloadPromise) return;
  const prefix = basePath.endsWith("/") ? basePath : `${basePath}/`;
  vadPreloadPromise = Promise.all([
    import("@ricky0123/vad-web").catch(() => {}),
    ...VAD_PRELOAD_FILES.map((file) =>
      fetch(`${prefix}${file}`, { cache: "force-cache" }).catch(() => {}),
    ),
  ]).then(() => undefined);
}

interface VadInstance {
  start: () => Promise<void> | void;
  pause: () => Promise<void> | void;
  destroy?: () => Promise<void> | void;
}

export interface VoiceDictationButtonProps {
  endpoint: string;
  language?: Language;
  disabled?: boolean;
  vadAssetPath?: string;
  stopSignal?: number;
  onTranscript: (text: string) => void;
  onStatusChange?: (status: {
    listening: boolean;
    speaking: boolean;
    transcribing: boolean;
    notice: string | null;
  }) => void;
}

function float32ToWavBytes(samples: Float32Array, sampleRate: number): Uint8Array {
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function VoiceDictationButton({
  endpoint,
  language = "fr",
  disabled = false,
  vadAssetPath = "/vad/",
  stopSignal = 0,
  onTranscript,
  onStatusChange,
}: VoiceDictationButtonProps) {
  const copy = COMMON_UI_COPY[language];
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const vadRef = useRef<VadInstance | null>(null);
  const timerRef = useRef<number | null>(null);
  const pendingRef = useRef(0);
  const unmountedRef = useRef(false);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  useEffect(() => {
    onStatusChange?.({
      listening: isListening,
      speaking: isSpeaking,
      transcribing: isTranscribing,
      notice,
    });
  }, [isListening, isSpeaking, isTranscribing, notice, onStatusChange]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    clearTimer();
    if (vadRef.current) {
      void vadRef.current.pause();
    }
    setIsListening(false);
    setIsSpeaking(false);
  }, [clearTimer]);

  const startLimitTimer = useCallback(() => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      if (vadRef.current) {
        vadRef.current.pause();
      }
      setIsListening(false);
      setIsSpeaking(false);
      setNotice(copy.voiceMaxReached);
    }, MAX_VOICE_SECONDS * 1000);
  }, [clearTimer, copy.voiceMaxReached]);

  const transcribe = useCallback(
    async (audio: Float32Array) => {
      const clipped =
        audio.length > MAX_VOICE_SAMPLES
          ? audio.subarray(0, MAX_VOICE_SAMPLES)
          : audio;
      const wavBytes = float32ToWavBytes(clipped, VAD_SAMPLE_RATE);
      const audioBase64 = bytesToBase64(wavBytes);
      pendingRef.current += 1;
      setIsTranscribing(true);
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audio_base64: audioBase64, format: "wav" }),
        });
        if (res.status === 429) {
          setNotice(copy.voiceRateLimited);
          stop();
          return;
        }
        if (res.status === 413) {
          setNotice(copy.voiceTooLong);
          return;
        }
        if (!res.ok) {
          setNotice(copy.voiceFailed);
          return;
        }
        const data = (await res.json()) as { text?: unknown };
        const text = typeof data?.text === "string" ? data.text.trim() : "";
        if (text) {
          setNotice(null);
          onTranscriptRef.current(text);
        }
      } catch {
        setNotice(copy.voiceFailed);
      } finally {
        pendingRef.current = Math.max(0, pendingRef.current - 1);
        if (pendingRef.current === 0) {
          setIsTranscribing(false);
        }
      }
    },
    [copy.voiceFailed, copy.voiceRateLimited, copy.voiceTooLong, endpoint, stop],
  );

  const transcribeRef = useRef(transcribe);
  transcribeRef.current = transcribe;

  const start = useCallback(async () => {
    if (document.hidden) return;
    setNotice(null);
    if (vadRef.current) {
      try {
        await vadRef.current.start();
        if (unmountedRef.current || document.hidden) {
          void vadRef.current.pause();
          setIsListening(false);
          setIsSpeaking(false);
          return;
        }
        setIsListening(true);
        startLimitTimer();
      } catch {
        setNotice(copy.voiceUnavailable);
      }
      return;
    }

    setIsLoading(true);
    try {
      const { MicVAD } = await import("@ricky0123/vad-web");
      const instance = await MicVAD.new({
        startOnLoad: false,
        onSpeechStart: () => {
          setIsSpeaking(true);
        },
        onSpeechEnd: (audio: Float32Array) => {
          setIsSpeaking(false);
          void transcribeRef.current(audio);
        },
        onVADMisfire: () => {
          setIsSpeaking(false);
        },
        baseAssetPath: vadAssetPath,
        onnxWASMBasePath: vadAssetPath,
        positiveSpeechThreshold: 0.5,
        negativeSpeechThreshold: 0.35,
        minSpeechMs: 300,
        redemptionMs: 900,
        preSpeechPadMs: 300,
      });
      if (unmountedRef.current) {
        void instance.destroy?.();
        return;
      }
      vadRef.current = instance;
      if (document.hidden) {
        return;
      }
      await instance.start();
      if (unmountedRef.current || document.hidden) {
        void instance.pause();
        setIsListening(false);
        setIsSpeaking(false);
        return;
      }
      setIsListening(true);
      startLimitTimer();
    } catch {
      setNotice(copy.voiceUnavailable);
    } finally {
      setIsLoading(false);
    }
  }, [copy.voiceUnavailable, startLimitTimer, vadAssetPath]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", stop);
    };
  }, [stop]);

  useEffect(() => {
    if (stopSignal > 0 && isListening) {
      stop();
    }
  }, [stopSignal, isListening, stop]);

  useEffect(() => {
    if (disabled && isListening) {
      stop();
    }
  }, [disabled, isListening, stop]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      clearTimer();
      if (vadRef.current) {
        void vadRef.current.destroy?.();
        vadRef.current = null;
      }
    };
  }, [clearTimer]);

  const label = isLoading
    ? copy.voiceLoading
    : isListening
      ? copy.voiceStop
      : copy.voiceStart;

  return (
    <button
      type="button"
      onPointerEnter={() => preloadVoiceAssets(vadAssetPath)}
      onFocus={() => preloadVoiceAssets(vadAssetPath)}
      onClick={() => {
        if (isListening) {
          stop();
        } else {
          void start();
        }
      }}
      disabled={disabled || isLoading}
      aria-label={label}
      aria-pressed={isListening}
      title={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border transition-[background-color,border-color,color,opacity,transform] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-40 motion-safe:active:scale-[0.96] ${
        isListening
          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
          : "border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
      }`}
    >
      {isLoading || isTranscribing ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : isListening ? (
        <MicOff
          className={`h-4 w-4 ${isSpeaking ? "animate-pulse" : ""}`}
          aria-hidden="true"
        />
      ) : (
        <Mic className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
