import type { ActionMode, Adventure, Settings, StoryCard, Turn, World } from "./types";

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

export function triggeredCards(cards: StoryCard[], recentText: string): StoryCard[] {
  const haystack = recentText.toLowerCase();
  return cards.filter((card) => {
    if (card.alwaysOn) return true;
    return card.keys
      .split(",")
      .map((key) => key.trim().toLowerCase())
      .filter(Boolean)
      .some((key) => haystack.includes(key));
  });
}

export function recentTranscript(turns: Turn[], limit = 12): string {
  return turns
    .slice(-limit)
    .map((turn) => (turn.kind === "player" ? `PLAYER: ${turn.text}` : `STORY: ${turn.text}`))
    .join("\n\n");
}

export function buildMessages(adventure: Adventure, worldTitle: string, mode: ActionMode, actionText: string, diceNote: string) {
  const recent = recentTranscript(adventure.turns);
  const cards = triggeredCards(adventure.cards, `${recent}\n${actionText}\n${adventure.plotEssentials}`);
  const cardText = cards.map((card) => `${card.name}: ${card.entry}`).join("\n");
  const characterText = adventure.characters.map((character) => `${character.name} (${character.role}): ${character.notes}`).join("\n");
  const rpgText = adventure.rpgEnabled
    ? `Stats: ${Object.entries(adventure.stats)
        .map(([key, value]) => `${key} ${value}`)
        .join(", ")}\nInventory: ${adventure.inventory.join(", ") || "empty"}`
    : `Inventory: ${adventure.inventory.join(", ") || "empty"}`;

  const system = [
    "You are the narrator of Emberlore, an interactive story.",
    "Write the next passage only. Do not speak as the player. Do not decide the player's next action.",
    "Resolve the player's latest action, including failure when the attempt is implausible or a dice note says it failed.",
    "Use second person unless the author's note asks for another voice.",
    "After the passage, write a line containing only %%CHOICES%% and then four short possible actions, one per line, each starting with '- '.",
    "Do not mention the choice marker inside the story.",
  ].join(" ");

  const user = [
    `WORLD TITLE: ${worldTitle}`,
    `PLAYER NAME: ${adventure.playerName}`,
    `PLOT ESSENTIALS:\n${adventure.plotEssentials || "(none)"}`,
    `STORY CARDS:\n${cardText || "(none)"}`,
    `CHARACTERS:\n${characterText || "(none)"}`,
    rpgText,
    adventure.summary ? `SUMMARY OF EARLIER EVENTS:\n${adventure.summary}` : "",
    `RECENT STORY:\n${recent || "(the story is just beginning)"}`,
    adventure.authorsNote ? `AUTHOR'S NOTE: [${adventure.authorsNote}]` : "",
    diceNote,
    `PLAYER ACTION (${mode.toUpperCase()}):\n${actionText}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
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
  };
}

export function adventureFromWorld(world: World, playerName: string, rpgEnabled: boolean): Adventure {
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
    plotEssentials: world.plotEssentials,
    authorsNote: world.authorsNote,
    cards: world.cards,
    characters: world.characters,
    inventory: [...world.inventory],
    stats: { Vigor: 2, Wit: 2, Nerve: 2, Luck: 1 },
    rpgEnabled,
    suggestions: world.suggestions,
    slots: [],
    undo: [],
    redo: [],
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
    ttsEnabled: true,
    ttsAuto: true,
    ttsProvider: "system",
    ttsVoice: "",
    ttsSpeed: 1,
    imagesEnabled: false,
    rpgDefault: false,
  };
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function compressSummary(turns: Turn[], previous: string): string {
  const older = turns.slice(0, Math.max(0, turns.length - 10));
  if (older.length === 0) return previous;
  const lines = older
    .filter((turn) => turn.kind === "story")
    .map((turn) => turn.text.split(/(?<=[.!?])\s+/)[0])
    .filter(Boolean);
  const joined = lines.slice(-8).join(" ");
  return [previous, joined].filter(Boolean).join(" ").slice(-1800);
}
