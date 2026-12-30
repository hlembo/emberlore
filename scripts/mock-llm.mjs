import http from "node:http";

const port = Number(process.env.PORT || 8787);

function replyFor(body) {
  const messages = body.messages || [];
  const system = messages.find((message) => message.role === "system")?.content || "";
  const last = [...messages].reverse().find((message) => message.role === "user");
  const text = last?.content || "";
  if (/Suggest exactly four/i.test(system)) {
    if (/ENDING:|%%ENDING%%|there is no rescue/i.test(text)) {
      return ["- Retry last turn", "- Restart this story", "- Start a new story", "- Undo the ending"].join("\n");
    }
    if (/\b(kill|stab|burn|attack|poison|chaos)\b/i.test(text)) {
      return [
        "- Strike before anyone recovers",
        "- Demand what they are hiding",
        "- Slip away under the noise",
        "- Do something reckless and loud",
      ].join("\n");
    }
    if (/\b(sneak|hide|whisper|shadow)\b/i.test(text)) {
      return [
        "- Stay in the shadow and listen",
        "- Pick the nearer lock",
        "- Leave a false trail",
        "- Risk one quiet question",
      ].join("\n");
    }
    return [
      "- Press the advantage",
      "- Wait and watch",
      "- Try a surprising approach",
      "- Ask one careful question",
    ].join("\n");
  }
  if (/running summary/i.test(system))
    return "The earlier road, the named people, and the starting errand remain part of the story.";
  const mode = (text.match(/PLAYER ACTION \(([^)]+)\)/) || [])[1] || "DO";
  const action = (text.match(/PLAYER ACTION \(([^)]+)\):\n([\s\S]*?)(?:\nRESPAWN:|$)/) || [])[2] || "look around";
  if (mode === "STORY" && /\b(i die|i am dead|i kill myself)\b/i.test(action)) {
    return `What you wrote happens. You die on the Lantern Road. The shuttered light goes still, Mara's cart stays in the mud, and the errand to the Ashen Gate ends with you. There is no rescue and no second chance in this telling.\n%%ENDING%%\ndeath`;
  }
  if (/\b(jump off|drink poison|attack everyone|leap from)\b/i.test(action)) {
    return `The choice lands badly. ${action.trim().slice(0, 140)} The consequence is immediate, and nobody undoes it.`;
  }
  const world = (text.match(/Title: (.+)/) || [])[1] || "the road";
  return `The scene in ${world.trim()} answers you directly. You acted: ${action.trim().slice(0, 160)}. The moment stays open.`;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/v1/models") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ data: [{ id: "mock-narrator" }] }));
    return;
  }
  if (req.method === "POST" && req.url === "/v1/chat/completions") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    const text = replyFor(body);
    if (!body.stream) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: text } }] }));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    for (const word of text.split(/(\s+)/)) {
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: word } }] })}\n\n`);
      await new Promise((resolve) => setTimeout(resolve, 8));
    }
    res.write("data: [DONE]\n\n");
    res.end();
    return;
  }
  res.writeHead(404);
  res.end("not found");
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Mock narrator listening on http://127.0.0.1:${port}/v1`);
});
