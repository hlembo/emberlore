import { splitSentences } from "./engine";
import type { Turn } from "./types";

export interface NarrationUtterance {
  text: string;
  rate: number;
  voice: unknown;
  onend: ((event?: unknown) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
}

export interface NarrationSynth {
  cancel: () => void;
  speak: (utterance: NarrationUtterance) => void;
  pause: () => void;
  resume: () => void;
  paused: boolean;
}

export interface NarratorOptions {
  synth: NarrationSynth;
  createUtterance: (text: string) => NarrationUtterance;
  getVoice: () => unknown;
  getRate: () => number;
  onSentence?: (sentence: string) => void;
  onStart?: () => void;
  onIdle?: () => void;
  schedule?: (callback: () => void) => void;
}

export interface Narrator {
  speakPassage: (text: string) => void;
  stop: () => void;
  skip: () => void;
  pause: () => void;
  resume: () => void;
  toggle: () => void;
  isActive: () => boolean;
  generation: () => number;
}

const CANCEL_ERRORS = new Set(["interrupted", "canceled", "cancelled"]);

export function storyPassageText(turn: Turn | undefined): string {
  if (!turn || turn.kind !== "story") return "";
  return turn.text.trim();
}

export function createNarrator(options: NarratorOptions): Narrator {
  const schedule =
    options.schedule ||
    ((callback) => {
      window.setTimeout(callback, 60);
    });
  let generation = 0;
  let sentences: string[] = [];
  let index = 0;
  let active = false;

  function cancelSynth() {
    options.synth.cancel();
    if (options.synth.paused) options.synth.resume();
  }

  function idle() {
    active = false;
    sentences = [];
    index = 0;
    options.onIdle?.();
  }

  function speakIndex(token: number) {
    if (token !== generation || !active) return;
    if (index >= sentences.length) {
      idle();
      return;
    }
    const sentence = sentences[index];
    options.onSentence?.(sentence);
    const utterance = options.createUtterance(sentence);
    utterance.rate = options.getRate();
    const voice = options.getVoice();
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      if (token !== generation || !active) return;
      index += 1;
      speakIndex(token);
    };
    utterance.onerror = (event) => {
      if (token !== generation || !active) return;
      const error = String(event?.error || "");
      if (CANCEL_ERRORS.has(error)) return;
      generation += 1;
      cancelSynth();
      idle();
    };
    options.synth.speak(utterance);
  }

  function begin(nextSentences: string[], startAt: number) {
    generation += 1;
    const token = generation;
    cancelSynth();
    sentences = nextSentences;
    index = startAt;
    if (!sentences.length || index >= sentences.length) {
      idle();
      return;
    }
    active = true;
    options.onStart?.();
    schedule(() => {
      if (token !== generation || !active) return;
      speakIndex(token);
    });
  }

  return {
    speakPassage(text: string) {
      const passage = text.trim();
      if (!passage) return;
      begin(splitSentences(passage), 0);
    },
    stop() {
      generation += 1;
      cancelSynth();
      idle();
    },
    skip() {
      if (!active || !sentences.length) return;
      begin(sentences, index + 1);
    },
    pause() {
      if (active) options.synth.pause();
    },
    resume() {
      if (options.synth.paused) options.synth.resume();
    },
    toggle() {
      if (!active) return;
      if (options.synth.paused) options.synth.resume();
      else options.synth.pause();
    },
    isActive() {
      return active;
    },
    generation() {
      return generation;
    },
  };
}
