const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const SECRET_NAMES = ["openai", "xai", "anthropic", "custom", "elevenlabs", "openaiImage"];

let mainWindow = null;
const inflight = new Map();
let sayProcess = null;

function userFile(name) {
  return path.join(app.getPath("userData"), name);
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function loadSecrets() {
  return readJson(userFile("secrets.json"), {});
}

function saveSecrets(secrets) {
  writeJson(userFile("secrets.json"), secrets);
}

function encryptSecret(value) {
  if (safeStorage.isEncryptionAvailable()) {
    return { mode: "safe", value: safeStorage.encryptString(value).toString("base64") };
  }
  return { mode: "plain", value: Buffer.from(value, "utf8").toString("base64") };
}

function decryptSecret(record) {
  if (!record || !record.value) return "";
  try {
    if (record.mode === "safe" && safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(Buffer.from(record.value, "base64"));
    }
    return Buffer.from(record.value, "base64").toString("utf8");
  } catch {
    return "";
  }
}

function getSecret(name) {
  return decryptSecret(loadSecrets()[name]);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: "#100e0c",
    title: "Emberlore",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 16, y: 18 },
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.EMBERLORE_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

function providerConfig(provider, settings) {
  if (provider === "ollama") {
    return {
      kind: "openai",
      baseUrl: (settings.ollamaUrl || "http://127.0.0.1:11434").replace(/\/$/, "") + "/v1",
      key: "ollama",
    };
  }
  if (provider === "openai") {
    return { kind: "openai", baseUrl: "https://api.openai.com/v1", key: getSecret("openai") };
  }
  if (provider === "xai") {
    return { kind: "openai", baseUrl: "https://api.x.ai/v1", key: getSecret("xai") };
  }
  if (provider === "anthropic") {
    return { kind: "anthropic", baseUrl: "https://api.anthropic.com/v1", key: getSecret("anthropic") };
  }
  if (provider === "custom") {
    return {
      kind: "openai",
      baseUrl: (settings.customBaseUrl || "").replace(/\/$/, ""),
      key: getSecret("custom") || "custom",
    };
  }
  return { kind: "demo" };
}

async function readSse(response, onData) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n");
    buffer = parts.pop() || "";
    for (const line of parts) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      onData(data);
    }
  }
}

function demoReply(messages) {
  const lastUser = [...messages].reverse().find((message) => message.role === "user");
  const text = lastUser ? lastUser.content : "";
  const actionMatch = text.match(/PLAYER ACTION \(([^)]+)\):\n([\s\S]*?)(?:\n\n|$)/);
  const mode = actionMatch ? actionMatch[1] : "Continue";
  const action = actionMatch ? actionMatch[2].trim() : "wait and watch";
  const worldMatch = text.match(/WORLD TITLE: (.+)/);
  const world = worldMatch ? worldMatch[1].trim() : "this place";
  const cleaned = action.replace(/\s+/g, " ").slice(0, 180);
  const passage = [
    `The world of ${world} takes the measure of what you just did. You chose to ${String(mode).toLowerCase() === "say" ? "speak" : String(mode).toLowerCase() === "story" ? "shape the scene" : "act"}: ${cleaned || "hold still and listen"}.`,
    `Something nearby answers. A sound, a glance, a door that was shut a moment ago. The consequence is specific enough to follow, and unfinished enough that the next choice is still yours.`,
    `You are not rushed. The scene waits, warm as a held ember, for whatever you do next.`,
  ].join("\n\n");
  const choices = [
    `Ask what just changed in ${world}`,
    "Look more carefully at your surroundings",
    "Speak to whoever is closest",
    "Move toward the nearest exit or path",
  ];
  return `${passage}\n%%CHOICES%%\n${choices.map((choice) => `- ${choice}`).join("\n")}`;
}

async function streamDemo(requestId, messages, sender) {
  const full = demoReply(messages);
  const words = full.split(/(\s+)/);
  for (const word of words) {
    if (!inflight.has(requestId)) return;
    sender.send("llm:chunk", { requestId, text: word });
    await new Promise((resolve) => setTimeout(resolve, 12));
  }
}

async function streamOpenAi(requestId, config, model, messages, temperature, sender, signal) {
  if (!config.baseUrl) throw new Error("Set a custom endpoint URL in Settings.");
  if (!config.key) throw new Error("Add an API key for this provider in Settings.");
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.key}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      stream: true,
    }),
    signal,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Model request failed (${response.status}): ${detail.slice(0, 400)}`);
  }
  await readSse(response, (data) => {
    try {
      const json = JSON.parse(data);
      const text = json.choices?.[0]?.delta?.content || "";
      if (text) sender.send("llm:chunk", { requestId, text });
    } catch {
      // Ignore malformed keep-alive lines.
    }
  });
}

async function streamAnthropic(requestId, config, model, messages, temperature, sender, signal) {
  if (!config.key) throw new Error("Add an Anthropic API key in Settings.");
  const system = messages.filter((message) => message.role === "system").map((message) => message.content).join("\n\n");
  const chat = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: message.content,
    }));
  const response = await fetch(`${config.baseUrl}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1400,
      temperature,
      stream: true,
      system,
      messages: chat,
    }),
    signal,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Claude request failed (${response.status}): ${detail.slice(0, 400)}`);
  }
  await readSse(response, (data) => {
    try {
      const json = JSON.parse(data);
      if (json.type === "content_block_delta" && json.delta?.text) {
        sender.send("llm:chunk", { requestId, text: json.delta.text });
      }
    } catch {
      // Ignore event lines that are not JSON deltas.
    }
  });
}

function listSayVoices() {
  return new Promise((resolve) => {
    if (process.platform !== "darwin") {
      resolve([]);
      return;
    }
    const child = spawn("say", ["-v", "?"]);
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.on("close", () => {
      const voices = output
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const match = line.match(/^(.+?)\s+([a-z]{2}[_-][A-Z]{2})\s+#/);
          if (!match) return null;
          return { name: match[1].trim(), lang: match[2], id: match[1].trim() };
        })
        .filter(Boolean);
      resolve(voices);
    });
    child.on("error", () => resolve([]));
  });
}

function stopSay() {
  if (sayProcess) {
    sayProcess.kill("SIGTERM");
    sayProcess = null;
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  stopSay();
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("library:load", () => readJson(userFile("library.json"), null));
ipcMain.handle("library:save", (_event, data) => {
  writeJson(userFile("library.json"), data);
  return true;
});

ipcMain.handle("secrets:status", () => {
  const secrets = loadSecrets();
  const status = {};
  for (const name of SECRET_NAMES) status[name] = Boolean(decryptSecret(secrets[name]));
  status.encryption = safeStorage.isEncryptionAvailable() ? "keychain" : "local";
  return status;
});

ipcMain.handle("secrets:set", (_event, name, value) => {
  if (!SECRET_NAMES.includes(name)) throw new Error("Unknown secret");
  const secrets = loadSecrets();
  if (!value) delete secrets[name];
  else secrets[name] = encryptSecret(String(value));
  saveSecrets(secrets);
  return true;
});

ipcMain.handle("secrets:clear", (_event, name) => {
  const secrets = loadSecrets();
  delete secrets[name];
  saveSecrets(secrets);
  return true;
});

ipcMain.handle("ollama:detect", async () => {
  try {
    const response = await fetch("http://127.0.0.1:11434/api/tags", { signal: AbortSignal.timeout(1500) });
    if (!response.ok) return { running: false, models: [] };
    const json = await response.json();
    const models = (json.models || []).map((model) => model.name);
    return { running: true, models };
  } catch {
    return { running: false, models: [] };
  }
});

ipcMain.handle("models:list", async (_event, provider) => {
  try {
    if (provider === "ollama") {
      const response = await fetch("http://127.0.0.1:11434/api/tags", { signal: AbortSignal.timeout(2000) });
      if (!response.ok) return [];
      const json = await response.json();
      return (json.models || []).map((model) => model.name);
    }
    if (provider === "openai" || provider === "xai" || provider === "custom") {
      const settings = readJson(userFile("library.json"), { settings: {} }).settings || {};
      const config = providerConfig(provider, settings);
      if (!config.baseUrl || (provider !== "custom" && !config.key)) return [];
      const response = await fetch(`${config.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${config.key}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return [];
      const json = await response.json();
      return (json.data || []).map((model) => model.id).slice(0, 80);
    }
    if (provider === "anthropic") {
      return ["claude-sonnet-4-5", "claude-opus-4-5", "claude-haiku-4-5", "claude-3-5-sonnet-latest"];
    }
    return [];
  } catch {
    return [];
  }
});

ipcMain.handle("llm:stream", async (event, payload) => {
  const requestId = payload.requestId;
  const controller = new AbortController();
  inflight.set(requestId, controller);
  const sender = event.sender;
  try {
    const settings = payload.settings || {};
    const provider = settings.provider || "demo";
    if (provider === "demo") {
      await streamDemo(requestId, payload.messages, sender);
    } else {
      const config = providerConfig(provider, settings);
      if (config.kind === "anthropic") {
        await streamAnthropic(requestId, config, payload.model, payload.messages, payload.temperature ?? 0.9, sender, controller.signal);
      } else {
        await streamOpenAi(requestId, config, payload.model, payload.messages, payload.temperature ?? 0.9, sender, controller.signal);
      }
    }
    return { ok: true };
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, cancelled: true };
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    inflight.delete(requestId);
  }
});

ipcMain.handle("llm:cancel", (_event, requestId) => {
  const controller = inflight.get(requestId);
  if (controller) controller.abort();
  inflight.delete(requestId);
  return true;
});

ipcMain.handle("tts:cloud", async (_event, payload) => {
  const text = String(payload.text || "").slice(0, 4000);
  if (!text) throw new Error("Nothing to narrate.");
  if (payload.provider === "openai") {
    const key = getSecret("openai");
    if (!key) throw new Error("Add an OpenAI key to use OpenAI voices.");
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: payload.model || "tts-1",
        voice: payload.voice || "alloy",
        input: text,
        speed: payload.speed || 1,
      }),
    });
    if (!response.ok) throw new Error(`OpenAI voice failed (${response.status})`);
    const buffer = Buffer.from(await response.arrayBuffer());
    return { mime: "audio/mpeg", base64: buffer.toString("base64") };
  }
  if (payload.provider === "elevenlabs") {
    const key = getSecret("elevenlabs");
    if (!key) throw new Error("Add an ElevenLabs key to use those voices.");
    const voice = payload.voice || "21m00Tcm4TlvDq8ikWAM";
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
      method: "POST",
      headers: {
        "xi-api-key": key,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: payload.model || "eleven_multilingual_v2",
      }),
    });
    if (!response.ok) throw new Error(`ElevenLabs voice failed (${response.status})`);
    const buffer = Buffer.from(await response.arrayBuffer());
    return { mime: "audio/mpeg", base64: buffer.toString("base64") };
  }
  throw new Error("Unknown voice provider.");
});

ipcMain.handle("tts:system-voices", () => listSayVoices());

ipcMain.handle("tts:system-speak", async (event, payload) => {
  stopSay();
  if (process.platform !== "darwin") return { ok: false, error: "System speech fallback is available on macOS." };
  const rate = Math.round(175 * (payload.speed || 1));
  const args = ["-r", String(rate)];
  if (payload.voice) args.push("-v", payload.voice);
  args.push(String(payload.text || ""));
  sayProcess = spawn("say", args);
  const sender = event.sender;
  sayProcess.on("close", () => {
    sayProcess = null;
    sender.send("tts:system-event", { type: "end" });
  });
  return { ok: true };
});

ipcMain.handle("tts:system-stop", () => {
  stopSay();
  return true;
});

ipcMain.handle("image:generate", async (_event, payload) => {
  const key = getSecret("openaiImage") || getSecret("openai");
  if (!key) throw new Error("Add an OpenAI key in Settings to generate scene images.");
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: payload.model || "dall-e-3",
      prompt: String(payload.prompt || "").slice(0, 900),
      size: "1024x1024",
      response_format: "b64_json",
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Image request failed (${response.status}): ${detail.slice(0, 240)}`);
  }
  const json = await response.json();
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error("The image service returned no picture.");
  return { dataUrl: `data:image/png;base64,${b64}` };
});

ipcMain.handle("adventure:export", async (_event, payload) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: "Export adventure",
    defaultPath: `${payload.title || "adventure"}.emberlore.json`,
    filters: [{ name: "Emberlore adventure", extensions: ["json"] }],
  });
  if (result.canceled || !result.filePath) return { ok: false };
  fs.writeFileSync(result.filePath, JSON.stringify(payload.data, null, 2));
  return { ok: true, path: result.filePath };
});

ipcMain.handle("adventure:import", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Import adventure",
    filters: [{ name: "Emberlore adventure", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (result.canceled || !result.filePaths[0]) return { ok: false };
  const data = JSON.parse(fs.readFileSync(result.filePaths[0], "utf8"));
  return { ok: true, data };
});

ipcMain.handle("shell:open", (_event, url) => {
  if (typeof url === "string" && /^https?:\/\//.test(url)) shell.openExternal(url);
  return true;
});
