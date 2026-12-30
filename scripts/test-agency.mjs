import { build } from "esbuild";

const bundled = await build({
  stdin: {
    contents: `
      export { adventureFromWorld, defaultSettings, storyDeclaresDeath, splitEnding, passageReversesDeath, endingSuggestions } from "../src/engine.ts";
      export { buildNarratorPrompt, buildSuggestionPrompt } from "../src/context.ts";
      export { STARTER_WORLDS } from "../src/worlds.ts";
    `,
    resolveDir: new URL(".", import.meta.url).pathname,
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  write: false,
  platform: "node",
});
const lib = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`);

const world = lib.STARTER_WORLDS.find((item) => item.id === "lantern-road");
const settings = lib.defaultSettings();
const adventure = lib.adventureFromWorld(world, "Traveler", false);
adventure.turns.push({ id: "p1", kind: "player", mode: "story", text: "I die" });

const narrator = lib.buildNarratorPrompt(adventure, world.title, "story", "I die", "", settings);
const instructions = narrator.messages[0].content;
const checks = [
  ["story canon", /Story mode[\s\S]*canon/i.test(instructions)],
  ["no rescue", /never soften, reverse, rescue, or ignore/i.test(instructions)],
  ["death is death", /If the player writes that the character dies, the character dies/i.test(instructions)],
  ["reckless consequences", /Act dumb, and the result is bad/i.test(instructions)],
  ["no protection", /Do not protect the player/i.test(instructions)],
  ["ending marker", /%%ENDING%%/.test(instructions)],
  ["declares death", lib.storyDeclaresDeath("story", "I die")],
  ["do mode is not story death", !lib.storyDeclaresDeath("do", "I die")],
  ["split ending", lib.splitEnding("You fall.\n%%ENDING%%\ndeath").ended === "death"],
  ["reversal detected", lib.passageReversesDeath("Somehow you survive the fall.")],
];

adventure.turns.push({
  id: "s1",
  kind: "story",
  text: "You sneak along the hedge and hide in the shadow.",
});
adventure.turns.push({
  id: "p2",
  kind: "player",
  mode: "do",
  text: "You sneak along the hedge and hide in the shadow.",
});
const sneaky = lib.buildSuggestionPrompt(adventure, "You sneak along the hedge and hide in the shadow.", settings);
adventure.turns.push({ id: "p3", kind: "player", mode: "do", text: "You attack the guard and scream." });
const chaotic = lib.buildSuggestionPrompt(adventure, "The guard staggers. The lane is loud with the fight.", settings);
adventure.ended = "death";
const ending = lib.buildSuggestionPrompt(adventure, "You die on the road. There is no rescue.", settings);

checks.push(
  ["suggestion prompt has recent inputs", /Recent player inputs:/.test(sneaky.messages[1].content)],
  [
    "suggestion prompt has summary slot",
    /Summary:|Latest passage:/.test(sneaky.messages[1].content) ||
      sneaky.messages[1].content.includes("Latest passage"),
  ],
  ["sneaky inputs present", /sneak along the hedge/i.test(sneaky.messages[1].content)],
  ["chaotic inputs present", /attack the guard/i.test(chaotic.messages[1].content)],
  ["ending flag present", /ENDING: death/.test(ending.messages[1].content)],
  ["ending suggestions", lib.endingSuggestions().includes("Retry last turn")],
);

const failed = checks.filter(([, ok]) => !ok);
for (const [name, ok] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
if (failed.length) {
  console.error(`FAILED ${failed.length}`);
  process.exit(1);
}
console.log("agency prompt checks passed");
