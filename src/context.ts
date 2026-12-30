import type { ActionMode, Adventure, Settings, StoryCard, Turn } from "./types";

export interface PromptSection {
  id: string;
  label: string;
  text: string;
  tokens: number;
}

export interface BuiltPrompt {
  messages: Array<{ role: "system" | "user"; content: string }>;
  sections: PromptSection[];
  promptTokens: number;
  contextLimit: number;
  replyReserve: number;
  includedTurns: number;
  omittedTurns: number;
  triggeredCards: string[];
}

const NARRATOR_INSTRUCTIONS = [
  "You are the narrator of Emberlore, an interactive story.",
  "Player agency is absolute. Do not speak as the player, and do not choose the player's next action.",
  "In Story mode, the player is writing what happens. Treat that text as canon. Continue from it. Never soften, reverse, rescue, or ignore it.",
  "If the player writes that the character dies, the character dies. Do not invent a last-second rescue, a dream, or a survival twist.",
  "In Do mode, actions can fail. Reckless, foolish, or impossible actions get the consequences they earn. Act dumb, and the result is bad.",
  "Do not protect the player from the outcome of a choice. Do not bias the story toward safety, success, or a happy result.",
  "If the character dies or the story reaches a real ending, write a fitting final passage, then a line containing only %%ENDING%% and then death or ending.",
  "If respawning is allowed, still honor the death or failure, then say that the character returns.",
  "Use second person unless the author's note asks for another voice.",
  "Keep names, the starting quest, and unresolved promises consistent with the world setup, plot essentials, story cards, and summary.",
  "Do not append suggested actions. The game asks for those separately.",
].join(" ");

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 3.6));
}

export function contextLimit(settings: Settings): number {
  if (settings.provider === "ollama" || settings.provider === "demo") {
    return clamp(settings.numCtx || 16384, 2048, 131072);
  }
  if (settings.cloudContext) return clamp(settings.cloudContext, 4096, 1000000);
  if (settings.provider === "openai") return 128000;
  if (settings.provider === "xai") return 131072;
  if (settings.provider === "anthropic") return 200000;
  return 32768;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function triggeredCards(cards: StoryCard[], haystack: string): StoryCard[] {
  const text = haystack.toLowerCase();
  return cards.filter((card) => {
    if (card.alwaysOn) return true;
    return card.keys
      .split(",")
      .map((key) => key.trim().toLowerCase())
      .filter(Boolean)
      .some((key) => text.includes(key));
  });
}

function turnLine(turn: Turn): string {
  return turn.kind === "player" ? `PLAYER: ${turn.text}` : `STORY: ${turn.text}`;
}

function section(id: string, label: string, text: string): PromptSection {
  return { id, label, text, tokens: estimateTokens(text) };
}

export function worldSetupText(adventure: Adventure, worldTitle: string): string {
  const opening = adventure.opening || adventure.turns.find((turn) => turn.kind === "story")?.text || "";
  return [
    `Title: ${worldTitle || adventure.title}`,
    adventure.genre ? `Genre: ${adventure.genre}` : "",
    adventure.worldBlurb ? `Premise: ${adventure.worldBlurb}` : "",
    opening ? `Opening scene:\n${opening}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildNarratorPrompt(
  adventure: Adventure,
  worldTitle: string,
  mode: ActionMode,
  actionText: string,
  diceNote: string,
  settings: Settings,
): BuiltPrompt {
  const limit = contextLimit(settings);
  const replyReserve = 900;
  const budget = Math.max(1200, limit - replyReserve);

  const setup = worldSetupText(adventure, worldTitle);
  const characters =
    adventure.characters.map((character) => `${character.name} (${character.role}): ${character.notes}`).join("\n") ||
    "(none)";
  const essentials = adventure.plotEssentials || "(none)";
  const note = adventure.authorsNote || "(none)";
  const summary = adventure.summary || "(none yet)";
  const pack = adventure.rpgEnabled
    ? `Stats: ${Object.entries(adventure.stats)
        .map(([key, value]) => `${key} ${value}`)
        .join(", ")}\nInventory: ${adventure.inventory.join(", ") || "empty"}`
    : `Inventory: ${adventure.inventory.join(", ") || "empty"}`;

  const fixedTokens =
    estimateTokens(NARRATOR_INSTRUCTIONS) +
    estimateTokens(setup) +
    estimateTokens(characters) +
    estimateTokens(essentials) +
    estimateTokens(note) +
    estimateTokens(summary) +
    estimateTokens(pack) +
    estimateTokens(actionText) +
    estimateTokens(diceNote) +
    80;

  let remaining = Math.max(400, budget - fixedTokens);
  const chosen: Turn[] = [];
  for (let index = adventure.turns.length - 1; index >= 0; index -= 1) {
    const line = turnLine(adventure.turns[index]);
    const cost = estimateTokens(line) + 2;
    if (chosen.length >= 2 && cost > remaining) break;
    chosen.push(adventure.turns[index]);
    remaining -= cost;
  }
  chosen.reverse();

  const recent = chosen.map(turnLine).join("\n\n") || "(the story is just beginning)";
  const scan = [setup, essentials, summary, recent, actionText].join("\n");
  const cards = triggeredCards(adventure.cards, scan);
  const cardText = cards.length
    ? cards.map((card) => `${card.name}${card.alwaysOn ? " (always on)" : ""}: ${card.entry}`).join("\n")
    : "(none triggered)";

  const sections = [
    section("instructions", "Narrator instructions", NARRATOR_INSTRUCTIONS),
    section("world", "World setup", setup),
    section("characters", "Characters", characters),
    section("cards", "Story cards triggered", cardText),
    section("essentials", "Plot essentials", essentials),
    section("note", "Author's note", note),
    section("summary", "Running summary", summary),
    section("pack", "Inventory and stats", pack),
    section("recent", "Recent turns", recent),
    section(
      "action",
      "Player input",
      `PLAYER ACTION (${mode.toUpperCase()}):\n${actionText}${diceNote ? `\n${diceNote}` : ""}\nRESPAWN: ${adventure.allowRespawn ? "allowed" : "off"}`,
    ),
  ];

  const user = sections
    .filter((item) => item.id !== "instructions")
    .map((item) => `${item.label.toUpperCase()}:\n${item.text}`)
    .join("\n\n");

  const messages = [
    { role: "system" as const, content: NARRATOR_INSTRUCTIONS },
    { role: "user" as const, content: user },
  ];

  return {
    messages,
    sections,
    promptTokens: sections.reduce((sum, item) => sum + item.tokens, 0),
    contextLimit: limit,
    replyReserve,
    includedTurns: chosen.length,
    omittedTurns: Math.max(0, adventure.turns.length - chosen.length),
    triggeredCards: cards.map((card) => card.name),
  };
}

export function recentPlayerInputs(adventure: Adventure, limit = 6): string[] {
  return adventure.turns
    .filter((turn) => turn.kind === "player")
    .slice(-limit)
    .map((turn) => `${(turn.mode || "do").toUpperCase()}: ${turn.text}`);
}

export function buildSuggestionPrompt(adventure: Adventure, latestStory: string, settings: Settings): BuiltPrompt {
  const limit = contextLimit(settings);
  const instructions = [
    "Suggest exactly four short actions the player could take next.",
    "Write one action per line, each starting with '- '. Do not write story prose.",
    "Base them on the latest passage, the player's recent inputs, and the summary.",
    "Match the player's style. If they have been chaotic, violent, sneaky, or silly, include options in that vein.",
    "Mix the four: one bold, one cautious, one wildcard, and one that fits the current scene.",
    "Never suggest something that contradicts what just happened. If the character died or the story ended, do not suggest ordinary actions.",
  ].join(" ");
  const recent = recentPlayerInputs(adventure).join("\n") || "(none yet)";
  const body = [
    `World: ${adventure.title}`,
    adventure.summary ? `Summary: ${adventure.summary}` : "",
    `Recent player inputs:\n${recent}`,
    `Latest passage:\n${latestStory}`,
    adventure.ended ? `ENDING: ${adventure.ended}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const sections = [
    section("instructions", "Suggestion instructions", instructions),
    section("summary", "Running summary", adventure.summary || "(none)"),
    section("recent", "Recent player inputs", recent),
    section("action", "Latest passage", latestStory),
  ];
  return {
    messages: [
      { role: "system", content: instructions },
      { role: "user", content: body },
    ],
    sections,
    promptTokens: sections.reduce((sum, item) => sum + item.tokens, 0),
    contextLimit: limit,
    replyReserve: 200,
    includedTurns: 0,
    omittedTurns: 0,
    triggeredCards: [],
  };
}

export function buildSummaryPrompt(adventure: Adventure, olderTurns: Turn[], settings: Settings): BuiltPrompt {
  const limit = contextLimit(settings);
  const instructions =
    "Update the running summary of an interactive story. Keep character names, the starting quest, places, promises, and unresolved threats. Write one dense paragraph. Do not invent events.";
  const events = olderTurns.map(turnLine).join("\n\n");
  const body = [
    `World: ${adventure.title}`,
    `Plot essentials: ${adventure.plotEssentials}`,
    `Previous summary:\n${adventure.summary || "(none)"}`,
    `Events to fold in:\n${events}`,
  ].join("\n\n");
  const sections = [
    section("instructions", "Summary instructions", instructions),
    section("summary", "Running summary", adventure.summary || "(none)"),
    section("recent", "Recent turns", events),
  ];
  return {
    messages: [
      { role: "system", content: instructions },
      { role: "user", content: body },
    ],
    sections,
    promptTokens: sections.reduce((sum, item) => sum + item.tokens, 0),
    contextLimit: limit,
    replyReserve: 500,
    includedTurns: olderTurns.length,
    omittedTurns: 0,
    triggeredCards: [],
  };
}

export function localSummary(previous: string, olderTurns: Turn[]): string {
  const fresh = olderTurns
    .map((turn) => {
      const sentence = turn.text.split(/(?<=[.!?])\s+/)[0] || turn.text;
      return turn.kind === "player" ? `The player: ${sentence}` : sentence;
    })
    .filter(Boolean)
    .join(" ");
  const combined = [previous, fresh].filter(Boolean).join(" ").trim();
  if (estimateTokens(combined) <= 1400) return combined;
  const head = combined.slice(0, 1800);
  const tail = combined.slice(-1800);
  return `${head} … ${tail}`;
}

export function turnsOutsideRecent(adventure: Adventure, includedTurns: number): Turn[] {
  const omitted = Math.max(0, adventure.turns.length - includedTurns);
  return adventure.turns.slice(0, omitted);
}
