import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultSettings, migrateSettings } from "../src/engine";
import { createNarrator, storyPassageText, type NarrationUtterance } from "../src/narration";

class FakeSynth {
  spoken: string[] = [];
  current: NarrationUtterance | null = null;
  paused = false;
  cancelCount = 0;

  cancel() {
    this.cancelCount += 1;
    const previous = this.current;
    this.current = null;
    previous?.onerror?.({ error: "interrupted" });
    previous?.onend?.();
  }

  speak(utterance: NarrationUtterance) {
    this.current = utterance;
    this.spoken.push(utterance.text);
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  finish() {
    const utterance = this.current;
    this.current = null;
    utterance?.onend?.();
  }
}

function harness() {
  const synth = new FakeSynth();
  const pending: Array<() => void> = [];
  const sentences: string[] = [];
  const narrator = createNarrator({
    synth,
    createUtterance: (text) => ({ text, rate: 1, voice: null, onend: null, onerror: null }),
    getVoice: () => null,
    getRate: () => 0.7,
    onSentence: (sentence) => sentences.push(sentence),
    schedule: (callback) => pending.push(callback),
  });
  return {
    synth,
    narrator,
    sentences,
    flush() {
      const queued = pending.splice(0);
      for (const callback of queued) callback();
    },
  };
}

describe("single narrator", () => {
  it("reads one story passage a sentence at a time", () => {
    const play = harness();
    play.narrator.speakPassage("The lantern gutters. Mara waits.");
    play.flush();
    expect(play.synth.spoken).toEqual(["The lantern gutters."]);
    play.synth.finish();
    play.flush();
    expect(play.synth.spoken).toEqual(["The lantern gutters.", "Mara waits."]);
  });

  it("ignores stale end and error callbacks after a new passage starts", () => {
    const play = harness();
    play.narrator.speakPassage("Old road. Old gate. Old lantern.");
    play.flush();
    const stale = play.synth.current;
    play.synth.finish();
    play.flush();
    expect(play.synth.spoken.at(-1)).toBe("Old gate.");

    play.narrator.speakPassage("New rain. New door.");
    stale?.onerror?.({ error: "interrupted" });
    stale?.onend?.();
    play.flush();

    expect(play.synth.spoken).toEqual(["Old road.", "Old gate.", "New rain."]);
    play.synth.finish();
    play.flush();
    expect(play.synth.spoken).toEqual(["Old road.", "Old gate.", "New rain.", "New door."]);
    expect(play.synth.spoken.join(" ")).not.toContain("Old lantern");
  });

  it("does not start a second voice when cancel reports interrupted", () => {
    const play = harness();
    play.narrator.speakPassage("First sentence. Second sentence.");
    play.flush();
    play.narrator.speakPassage("Only the new passage.");
    play.flush();
    expect(play.synth.spoken.filter((line) => line.includes("Second"))).toEqual([]);
    expect(play.synth.spoken.at(-1)).toBe("Only the new passage.");
    expect(play.synth.cancelCount).toBeGreaterThan(0);
  });

  it("treats any saved voice provider other than system as the in-app narrator", () => {
    expect(migrateSettings({ ttsProvider: "openai" as never }).ttsProvider).toBe("system");
    expect(migrateSettings({ ttsProvider: "elevenlabs" as never }).ttsProvider).toBe("system");
    expect(migrateSettings({ ttsProvider: "system" }).ttsProvider).toBe("system");
    expect(defaultSettings().ttsProvider).toBe("system");
  });

  it("narrates story turns and ignores player lines", () => {
    expect(storyPassageText({ id: "1", kind: "story", text: "The road opens." })).toBe("The road opens.");
    expect(storyPassageText({ id: "2", kind: "player", text: "You look around." })).toBe("");
  });

  it("keeps extra speech engines out of the app", () => {
    const files = ["src/App.tsx", "src/narration.ts", "src/vite-env.d.ts", "electron/main.cjs", "electron/preload.cjs"];
    const source = files.map((file) => readFileSync(file, "utf8")).join("\n");
    expect(source).not.toMatch(/systemSpeak|systemStop|cloudSpeak|tts:system-speak|tts:cloud|spawn\("say"/);
    expect(source).not.toMatch(/elevenlabs/i);
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toContain("speakPassage(opening)");
    expect(app).toContain("speakPassage(storyTurn)");
    expect(app).toContain("speakPassage(last)");
    expect(app).not.toMatch(/speakPassage\([^)]*suggestion/i);
    expect(app).not.toMatch(/speakText|systemSpeak|cloudSpeak/);
    expect(app.match(/speechSynthesis\.speak/g)?.length).toBe(1);
  });
});
