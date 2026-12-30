import { buildNarratorPrompt } from "./context";
import type { ActionMode, Adventure, Settings, Turn, World } from "./types";

export function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function formatPlayerAction(mode: ActionMode, text: string, playerName: string): string {
  const trimmed = text.trim();
  if (mode === "say") return `${playerName} says, "${trimmed.replace(/^"|"$/g, "")}"`;
  if (mode === "story") return trimmed;
  if (mode === "continue") return "Continue the story.";
  const action = trimmed.replace(/^I\b/i, "You");
  return /^you\b/i.test(action) ? action : `You ${action.charAt(0).toLowerCase()}${action.slice(1)}`;
}

export function splitEnding(raw: string): { story: string; ended: null | "death" | "ending" } {
  const marker = "%%ENDING%%";
  const index = raw.indexOf(marker);
  if (index === -1) return { story: raw.trim(), ended: null };
  const tail = raw
    .slice(index + marker.length)
    .trim()
    .toLowerCase();
  return { story: raw.slice(0, index).trim(), ended: tail.startsWith("death") ? "death" : "ending" };
}

export function storyDeclaresDeath(mode: ActionMode, text: string): boolean {
  if (mode !== "story") return false;
  return /\b(i die|i am dead|i'm dead|i kill myself|my character dies|the character dies)\b/i.test(text);
}

export function passageReversesDeath(text: string): boolean {
  return /\b(surviv\w*|rescued|wake up|wakes up|not dead|somehow alive|pulled back|it was a dream)\b/i.test(text);
}

export function passageDeclaresDeath(text: string): boolean {
  return (
    /\b(you die|you are dead|you have died|you died|the character dies)\b/i.test(text) && !passageReversesDeath(text)
  );
}

export function endingSuggestions(): string[] {
  return ["Retry last turn", "Restart this story", "Start a new story", "Undo the ending"];
}

export function isEndingSuggestion(text: string): boolean {
  return endingSuggestions().some((item) => item.toLowerCase() === text.trim().toLowerCase());
}

export function suggestionsContradictEnding(choices: string[]): boolean {
  if (!choices.length) return true;
  return choices.some(
    (choice) =>
      /\b(run away|flee|escape|continue|look around|attack|ask)\b/i.test(choice) && !isEndingSuggestion(choice),
  );
}

export function splitStoryAndChoices(raw: string): { story: string; choices: string[] } {
  const marker = "%%CHOICES%%";
  const index = raw.indexOf(marker);
  if (index === -1) {
    return { story: raw.trim(), choices: [] };
  }
  const story = raw.slice(0, index).trim();
  const choices = raw
    .slice(index + marker.length)
    .split("\n")
    .map((line) => line.replace(/^\s*[-*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 4);
  return { story, choices };
}

export function fallbackChoices(): string[] {
  return [
    "Look around and take stock",
    "Ask a question of whoever is near",
    "Move toward the nearest way onward",
    "Check what you are carrying",
  ];
}

export function maybeRoll(adventure: Adventure, actionText: string): string {
  if (!adventure.rpgEnabled) return "";
  const risky = /\b(fight|attack|sneak|climb|persuade|pick|leap|force|hide|steal|dodge|cast)\b/i.test(actionText);
  if (!risky) return "";
  const roll = 1 + Math.floor(Math.random() * 20);
  const dc = 12;
  const success = roll >= dc;
  return `DICE: rolled ${roll} against ${dc}. The attempt ${success ? "succeeds" : "fails"}, and the story should honor that.`;
}

export function snapshotOf(adventure: Adventure) {
  return {
    turns: adventure.turns,
    summary: adventure.summary,
    inventory: adventure.inventory,
    stats: adventure.stats,
    suggestions: adventure.suggestions,
    plotEssentials: adventure.plotEssentials,
    ended: adventure.ended,
  };
}

export function adventureFromWorld(
  world: World,
  playerName: string,
  rpgEnabled: boolean,
  allowRespawn = false,
): Adventure {
  const opening: Turn = { id: uid("turn"), kind: "story", text: world.opening };
  return {
    id: uid("adv"),
    title: world.title,
    worldId: world.id,
    genre: world.genre,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    playerName: playerName || "Traveler",
    turns: [opening],
    summary: "",
    summaryThrough: 0,
    worldBlurb: world.blurb,
    opening: world.opening,
    plotEssentials: world.plotEssentials,
    authorsNote: world.authorsNote,
    cards: world.cards,
    characters: world.characters,
    inventory: [...world.inventory],
    stats: { Vigor: 2, Wit: 2, Nerve: 2, Luck: 1 },
    rpgEnabled,
    allowRespawn: Boolean(world.allowRespawn || allowRespawn),
    ended: null,
    suggestions: world.suggestions,
    slots: [],
    undo: [],
    redo: [],
  };
}

export function migrateSettings(saved: Partial<Settings> | null | undefined): Settings {
  const defaults = defaultSettings();
  if (!saved) return defaults;
  return {
    ...defaults,
    ...saved,
    ttsProvider: "system",
  };
}

export function defaultSettings(): Settings {
  return {
    firstRunDone: false,
    provider: "demo",
    model: "emberlore-demo",
    ollamaUrl: "http://127.0.0.1:11434",
    customBaseUrl: "https://openrouter.ai/api/v1",
    temperature: 0.9,
    numCtx: 16384,
    cloudContext: 0,
    ttsEnabled: true,
    ttsAuto: true,
    ttsProvider: "system",
    ttsVoice: "",
    ttsSpeed: 1,
    imagesEnabled: false,
    rpgDefault: false,
    respawnDefault: false,
  };
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export {
  buildNarratorPrompt,
  buildSuggestionPrompt,
  buildSummaryPrompt,
  contextLimit,
  estimateTokens,
  localSummary,
  turnsOutsideRecent,
} from "./context";

export function buildMessages(
  adventure: Adventure,
  worldTitle: string,
  mode: ActionMode,
  actionText: string,
  diceNote: string,
) {
  return buildNarratorPrompt(adventure, worldTitle, mode, actionText, diceNote, defaultSettings()).messages;
}
