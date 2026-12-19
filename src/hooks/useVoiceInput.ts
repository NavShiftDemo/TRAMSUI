import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferencesStore } from '../store/preferencesStore';

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionResultEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

type SpeechCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export interface UseVoiceInputOptions {
  onResult: (transcript: string) => void;
  langOverride?: string;
}

export function applyVoiceTranscriptToElement(
  el: HTMLInputElement | HTMLTextAreaElement | null,
  transcript: string,
  inputType?: string
): void {
  if (!el) return;
  const cleaned =
    inputType === 'number'
      ? transcript.replace(/[^\d.-]/g, '')
      : el.value.trim()
        ? `${el.value.trimEnd()} ${transcript}`
        : transcript;
  if (!cleaned) return;

  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, cleaned);
  } else {
    el.value = cleaned;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.focus();
}

export function useVoiceInput({ onResult, langOverride }: UseVoiceInputOptions) {
  const resolvedSpeechLang = usePreferencesStore((s) => s.resolvedSpeechLang);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const isSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Voice recognition is not supported in this browser.');
      return;
    }

    if (recognitionRef.current) {
      const prev = recognitionRef.current;
      recognitionRef.current = null;
      prev.onresult = null;
      prev.onerror = null;
      prev.onend = null;
      try {
        prev.abort();
      } catch {
        // ignore
      }
    }

    setError(null);
    const recognition = new Ctor();
    recognition.lang = langOverride || resolvedSpeechLang();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      const segments: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res?.[0]?.transcript) {
          segments.push(res[0].transcript);
        }
      }
      const combined = segments.join(' ').trim();
      if (combined) {
        onResultRef.current(combined);
      }
    };

    recognition.onerror = (evt) => {
      if (recognitionRef.current !== recognition) return;
      if (evt.error !== 'no-speech' && evt.error !== 'aborted') {
        setError(`Mic error: ${evt.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  }, [langOverride, resolvedSpeechLang]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      const active = recognitionRef.current;
      recognitionRef.current = null;
      if (active) {
        active.onresult = null;
        active.onerror = null;
        active.onend = null;
        try {
          active.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    error,
    startListening,
    stopListening,
    toggleListening,
  };
}

export default useVoiceInput;
