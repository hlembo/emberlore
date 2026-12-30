import { describe, expect, it } from "vitest";
import { adventureFromWorld, defaultSettings, localSummary, turnsOutsideRecent } from "../src/engine";
import { buildNarratorPrompt, buildSuggestionPrompt, contextLimit, estimateTokens } from "../src/context";
import { STARTER_WORLDS } from "../src/worlds";

const world = STARTER_WORLDS.find((item) => item.id === "lantern-road");
if (!world) throw new Error("Lantern Road world is missing");

describe("prompt assembly and context budgeting", () => {
  it("estimates tokens from text length", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("abcd")).toBeGreaterThan(0);
  });

  it("uses the Ollama context size from settings", () => {
    const settings = { ...defaultSettings(), provider: "ollama" as const, numCtx: 16384 };
    expect(contextLimit(settings)).toBe(16384);
  });

  it("keeps world setup, plot essentials, and the opening in a narrator prompt", () => {
    const adventure = adventureFromWorld(world, "Traveler", false);
    const settings = { ...defaultSettings(), provider: "ollama" as const, model: "mistral-nemo", numCtx: 4096 };
    const built = buildNarratorPrompt(adventure, world.title, "do", "You look at Mara.", "", settings);
    const text = built.messages.map((message) => message.content).join("\n");

    expect(built.sections.map((section) => section.label)).toEqual([
      "Narrator instructions",
      "World setup",
      "Characters",
      "Story cards triggered",
      "Plot essentials",
      "Author's note",
      "Running summary",
      "Inventory and stats",
      "Recent turns",
      "Player input",
    ]);
    expect(text).toContain("Opening scene:");
    expect(text).toContain("Mara Venn");
    expect(text).toContain("Ashen Gate");
    expect(text).toContain("PLAYER ACTION (DO):");
    expect(built.promptTokens).toBeLessThanOrEqual(built.contextLimit);
  });

  it("keeps early facts after 42 turns and budgets a tight context", () => {
    const settings = { ...defaultSettings(), provider: "ollama" as const, model: "mistral-nemo:latest", numCtx: 4096 };
    const adventure = adventureFromWorld(world, "Traveler", false);

    for (let turn = 1; turn <= 42; turn += 1) {
      adventure.turns.push({
        id: `p${turn}`,
        kind: "player",
        text: `You walk farther along the hedges and count milestone ${turn}.`,
      });
      adventure.turns.push({
        id: `s${turn}`,
        kind: "story",
        text: `The hedges thin for a moment. Wind moves over the road. You keep the shuttered brass close and continue without naming anyone from the first mile. Turn marker ${turn} is behind you now, and the path ahead is only mud, rain, and a quiet cart track.`,
      });
      const fitted = buildNarratorPrompt(adventure, world.title, "continue", "Continue the story.", "", settings);
      const older = turnsOutsideRecent(adventure, fitted.includedTurns);
      if (older.length > (adventure.summaryThrough || 0)) {
        adventure.summary = localSummary(adventure.summary, older.slice(adventure.summaryThrough || 0));
        adventure.summaryThrough = older.length;
      }
    }

    const tight = buildNarratorPrompt(adventure, world.title, "do", "You ask who is still waiting.", "", settings);
    const wide = buildNarratorPrompt(adventure, world.title, "do", "You ask who is still waiting.", "", {
      ...settings,
      numCtx: 16384,
    });
    const finalText = tight.messages.map((message) => message.content).join("\n");

    for (const fact of ["Mara Venn", "Ashen Gate", "Harrow", "sealed lantern", "lantern courier", "eleven"]) {
      expect(finalText.toLowerCase()).toContain(fact.toLowerCase());
    }
    expect(finalText).toContain("Opening scene:");
    expect(tight.omittedTurns).toBeGreaterThan(0);
    expect(tight.promptTokens).toBeLessThan(tight.contextLimit);
    expect(wide.includedTurns).toBeGreaterThanOrEqual(tight.includedTurns);
    expect(adventure.summary.startsWith("The road is a pale thread")).toBe(true);
  });

  it("feeds suggestion prompts the latest passage, recent inputs, and summary", () => {
    const adventure = adventureFromWorld(world, "Traveler", false);
    adventure.summary = "The courier still carries the sealed lantern toward the Ashen Gate.";
    adventure.turns.push({ id: "p1", kind: "player", mode: "do", text: "You sneak along the hedge." });
    const built = buildSuggestionPrompt(adventure, "You stay hidden in the shadow.", defaultSettings());
    const body = built.messages[1].content;

    expect(built.sections.map((section) => section.label)).toEqual([
      "Suggestion instructions",
      "Running summary",
      "Recent player inputs",
      "Latest passage",
    ]);
    expect(body).toContain("You sneak along the hedge.");
    expect(body).toContain("You stay hidden in the shadow.");
    expect(body).toContain("sealed lantern");
    expect(built.messages[0].content).toMatch(/chaotic, violent, sneaky, or silly/);
  });
});
