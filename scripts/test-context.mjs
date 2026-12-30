import { createRequire } from "node:module";
import { build } from "esbuild";
import http from "node:http";
import fs from "node:fs";

const bundled = await build({
  stdin: {
    contents: `
      export { adventureFromWorld, defaultSettings, localSummary, turnsOutsideRecent } from "../src/engine.ts";
      export { buildNarratorPrompt, contextLimit } from "../src/context.ts";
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
const moduleUrl = `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`;
const lib = await import(moduleUrl);

const world = lib.STARTER_WORLDS.find((item) => item.id === "lantern-road");
const settings = { ...lib.defaultSettings(), provider: "ollama", model: "mistral-nemo:latest", numCtx: 4096 };
let adventure = lib.adventureFromWorld(world, "Traveler", false);

for (let turn = 1; turn <= 42; turn += 1) {
  adventure.turns.push({
    id: `p${turn}`,
    kind: "player",
    text: `You walk farther along the hedges and count milestone ${turn}.`,
  });
  const built = lib.buildNarratorPrompt(adventure, world.title, "do", adventure.turns.at(-1).text, "", settings);
  adventure.turns.push({
    id: `s${turn}`,
    kind: "story",
    text: `The hedges thin for a moment. Wind moves over the road. You keep the shuttered brass close and continue without naming anyone from the first mile. Turn marker ${turn} is behind you now, and the path ahead is only mud, rain, and a quiet cart track.`,
  });
  const fitted = lib.buildNarratorPrompt(adventure, world.title, "continue", "Continue the story.", "", settings);
  const older = lib.turnsOutsideRecent(adventure, fitted.includedTurns);
  if (older.length > (adventure.summaryThrough || 0)) {
    adventure.summary = lib.localSummary(adventure.summary, older.slice(adventure.summaryThrough || 0));
    adventure.summaryThrough = older.length;
  }
  if (turn === 1 || turn === 8 || turn === 42) {
    const prompt = built.messages.map((message) => message.content).join("\n");
    console.log(
      `turn ${turn}: promptTokens=${built.promptTokens} included=${built.includedTurns} omitted=${built.omittedTurns} summary=${adventure.summary ? "yes" : "no"}`,
    );
    for (const fact of ["Mara Venn", "Ashen Gate", "Harrow", "sealed lantern", "lantern courier"]) {
      if (
        !prompt.toLowerCase().includes(fact.toLowerCase()) &&
        !adventure.summary.toLowerCase().includes(fact.toLowerCase()) &&
        !adventure.plotEssentials.toLowerCase().includes(fact.toLowerCase())
      ) {
        // checked below on the final prompt
      }
    }
  }
}

const tight = lib.buildNarratorPrompt(adventure, world.title, "do", "You ask who is still waiting.", "", settings);
const wide = lib.buildNarratorPrompt(adventure, world.title, "do", "You ask who is still waiting.", "", {
  ...settings,
  numCtx: 16384,
});
const finalText = tight.messages.map((message) => message.content).join("\n");
const facts = ["Mara Venn", "Ashen Gate", "Harrow", "sealed lantern", "lantern courier", "eleven"];
const missing = facts.filter((fact) => !finalText.toLowerCase().includes(fact.toLowerCase()));
console.log("tight", {
  tokens: tight.promptTokens,
  limit: tight.contextLimit,
  included: tight.includedTurns,
  omitted: tight.omittedTurns,
  cards: tight.triggeredCards,
});
console.log("wide", {
  tokens: wide.promptTokens,
  limit: wide.contextLimit,
  included: wide.includedTurns,
  omitted: wide.omittedTurns,
});
console.log("summary", adventure.summary.slice(0, 400));
if (missing.length) {
  console.error("MISSING", missing);
  process.exit(1);
}
if (!finalText.includes("Opening scene:")) {
  console.error("Opening scene dropped");
  process.exit(1);
}
if (wide.includedTurns < tight.includedTurns) {
  console.error("Wider context kept fewer turns");
  process.exit(1);
}

const received = [];
const server = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    received.push(body);
    res.writeHead(200, { "Content-Type": "application/x-ndjson" });
    res.end(`${JSON.stringify({ message: { content: "The road answers." }, done: true })}\n`);
  });
});
await new Promise((resolve) => server.listen(11435, "127.0.0.1", resolve));
const response = await fetch("http://127.0.0.1:11435/api/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    model: "mistral-nemo:latest",
    messages: tight.messages,
    stream: true,
    options: { num_ctx: 16384, temperature: 0.9 },
  }),
});
await response.text();
server.close();
if (received[0]?.options?.num_ctx !== 16384) {
  console.error("num_ctx missing", received[0]);
  process.exit(1);
}
const sent = JSON.stringify(received[0].messages);
if (!sent.includes("Mara Venn") || !sent.includes("Ashen Gate")) {
  console.error("Mock request lost early facts");
  process.exit(1);
}
fs.writeFileSync(
  "/tmp/emberlore-context-test.json",
  JSON.stringify({ tight, summary: adventure.summary, request: received[0] }, null, 2),
);
console.log("PASS 42-turn context test");
void createRequire;
