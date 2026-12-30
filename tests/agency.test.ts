import { describe, expect, it } from "vitest";
import {
  adventureFromWorld,
  defaultSettings,
  endingSuggestions,
  passageReversesDeath,
  splitEnding,
  storyDeclaresDeath,
} from "../src/engine";
import { buildNarratorPrompt, buildSuggestionPrompt } from "../src/context";
import { STARTER_WORLDS } from "../src/worlds";

const world = STARTER_WORLDS.find((item) => item.id === "lantern-road");
if (!world) throw new Error("Lantern Road world is missing");

describe("player agency and endings", () => {
  it("tells the narrator that Story mode is canon and death is real", () => {
    const adventure = adventureFromWorld(world, "Traveler", false);
    const built = buildNarratorPrompt(adventure, world.title, "story", "I die", "", defaultSettings());
    const instructions = built.messages[0].content;

    expect(instructions).toMatch(/Story mode[\s\S]*canon/i);
    expect(instructions).toMatch(/never soften, reverse, rescue, or ignore/i);
    expect(instructions).toMatch(/the character dies/i);
    expect(instructions).toMatch(/Act dumb, and the result is bad/);
    expect(instructions).toMatch(/Do not protect the player/);
    expect(instructions).toContain("%%ENDING%%");
  });

  it("recognizes a Story-mode death and a reversed death", () => {
    expect(storyDeclaresDeath("story", "I die")).toBe(true);
    expect(storyDeclaresDeath("do", "I die")).toBe(false);
    expect(splitEnding("You fall.\n%%ENDING%%\ndeath").ended).toBe("death");
    expect(passageReversesDeath("Somehow you survive the fall.")).toBe(true);
  });

  it("marks an ended story in the suggestion prompt", () => {
    const adventure = adventureFromWorld(world, "Traveler", false);
    adventure.ended = "death";
    adventure.turns.push({ id: "p1", kind: "player", mode: "story", text: "I die" });
    const built = buildSuggestionPrompt(adventure, "You die on the road. There is no rescue.", defaultSettings());

    expect(built.messages[1].content).toContain("ENDING: death");
    expect(built.messages[0].content).toMatch(/do not suggest ordinary actions/i);
    expect(endingSuggestions()).toContain("Retry last turn");
  });
});
