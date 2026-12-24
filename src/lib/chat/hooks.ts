import { useCallback, useEffect, useRef, useState } from "react";
import { speechChunks } from "@/lib/chat/speech";
import {
  VOICE_BASE_MS,
  VOICE_LANGS,
  VOICE_PER_CHAR_MS,
  VOICE_START_MS,
  browserChunks,
  pickVoice,
  type VoiceSource,
} from "@/lib/chat/voice";
import { speakText } from "@/lib/chat/xai";

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
};

type SpeechResultEvent = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

function getSpeechRecognition(): (new () => SpeechRec) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useMic(onFinal: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRec | null>(null);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognition()));
  }, []);

  const stop = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    setListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return;
    }
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "es-AR";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (event) => {
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i];
        if (piece.isFinal) finalText += piece[0].transcript;
      }
      const trimmed = finalText.trim();
      if (trimmed) onFinalRef.current(trimmed);
    };
    rec.onerror = () => {
      setListening(false);
      recRef.current = null;
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
  }, [listening, stop]);

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported, listening, toggle, stop };
}

function getSynth(): SpeechSynthesis | null {
  if (typeof window === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return null;
  return window.speechSynthesis ?? null;
}

/** Lee con la voz del navegador. `onHandle` entrega cómo cortarla. */
function speakBrowser(text: string, onStart: () => void, onHandle: (cancel: () => void) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const synth = getSynth();
    if (!synth) {
      reject(new Error("Este navegador no tiene voz."));
      return;
    }
    const parts = browserChunks(text);
    if (!parts.length) {
      resolve();
      return;
    }
    let over = false;
    // Las frases quedan guardadas acá: si el navegador las descarta, no avisa que terminó.
    let queue: SpeechSynthesisUtterance[] = [];
    const end = (error?: string) => {
      if (over) return;
      over = true;
      window.clearTimeout(starting);
      window.clearTimeout(limit);
      queue = [];
      if (synth.speaking || synth.pending) synth.cancel();
      if (error) reject(new Error(error));
      else resolve();
    };
    const starting = window.setTimeout(() => {
      if (!synth.speaking) end("Este navegador no tiene voz.");
    }, VOICE_START_MS);
    const limit = window.setTimeout(() => end(), VOICE_START_MS + VOICE_BASE_MS + text.length * VOICE_PER_CHAR_MS);
    onHandle(() => end());

    const voice = pickVoice(synth.getVoices());
    queue = parts.map((part, i) => {
      const say = new SpeechSynthesisUtterance(part);
      say.lang = voice?.lang ?? VOICE_LANGS[0];
      if (voice) say.voice = voice;
      say.onstart = () => {
        window.clearTimeout(starting);
        onStart();
      };
      say.onerror = (e) =>
        end(
          e.error === "not-allowed"
            ? "El navegador pide un toque antes de hablar. Usá Escuchar."
            : "El navegador no pudo hablar.",
        );
      if (i === parts.length - 1) say.onend = () => end();
      return say;
    });
    for (const say of queue) synth.speak(say);
  });
}

export function useSpeaker() {
  /** Si este navegador trae voz. Se sabe recién en el navegador. */
  const [browser, setBrowser] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Cada lectura tiene su número: si cambia, la anterior deja de pedir audio. */
  const turnRef = useRef(0);
  const releaseRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    turnRef.current += 1;
    releaseRef.current?.();
    releaseRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setPlayingId(null);
    setBusy(false);
  }, []);

  const play = useCallback(
    async (id: string, text: string, voice: { source: VoiceSource; voiceId: string }) => {
      stop();
      const turn = turnRef.current;
      setBusy(true);
      setPlayingId(id);
      if (voice.source === "navegador") {
        try {
          await speakBrowser(
            text,
            () => setBusy(false),
            (cancel) => {
              releaseRef.current = cancel;
            },
          );
          if (turnRef.current === turn) stop();
        } catch (err) {
          if (turnRef.current !== turn) return;
          stop();
          throw err;
        }
        return;
      }
      const audio = new Audio();
      audioRef.current = audio;
      try {
        for (const piece of speechChunks(text)) {
          const blob = await speakText({ text: piece, voiceId: voice.voiceId });
          if (turnRef.current !== turn) return;
          if (urlRef.current) URL.revokeObjectURL(urlRef.current);
          urlRef.current = URL.createObjectURL(blob);
          audio.src = urlRef.current;
          const ended = new Promise<void>((resolve, reject) => {
            releaseRef.current = resolve;
            audio.onended = () => resolve();
            audio.onerror = () => reject(new Error("El audio no se pudo reproducir."));
          });
          await audio.play();
          setBusy(false);
          await ended;
          if (turnRef.current !== turn) return;
        }
        stop();
      } catch (err) {
        if (turnRef.current !== turn) return;
        stop();
        throw err;
      }
    },
    [stop],
  );

  useEffect(() => {
    const synth = getSynth();
    setBrowser(Boolean(synth));
    // La primera consulta suele volver vacía: se pide al abrir para tenerlas cuando haga falta.
    synth?.getVoices();
    // Al recargar, el navegador seguiría hablando solo.
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [stop]);

  return { play, stop, playingId, busy, browser };
}
