import http from "node:http";

const port = Number(process.env.PORT || 8787);

function replyFor(body) {
  const messages = body.messages || [];
  const last = [...messages].reverse().find((message) => message.role === "user");
  const text = last?.content || "";
  const action = (text.match(/PLAYER ACTION \(([^)]+)\):\n([\s\S]*)$/) || [])[2] || "look around";
  const world = (text.match(/WORLD TITLE: (.+)/) || [])[1] || "the road";
  return [
    `The scene in ${world.trim()} answers you directly. You acted: ${action.trim().slice(0, 160)}.`,
    "A detail shifts — a voice, a latch, a change in the light — and the moment stays open.",
    "%%CHOICES%%",
    "- Ask what just changed",
    "- Look more carefully",
    "- Speak to whoever is near",
    "- Move toward the nearest path",
  ].join("\n");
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
