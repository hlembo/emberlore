import { useEffect, useMemo, useRef, useState } from "react";
import {
  adventureFromWorld,
  buildNarratorPrompt,
  buildSuggestionPrompt,
  buildSummaryPrompt,
  defaultSettings,
  endingSuggestions,
  localSummary,
  turnsOutsideRecent,
  fallbackChoices,
  isEndingSuggestion,
  passageDeclaresDeath,
  passageReversesDeath,
  splitEnding,
  storyDeclaresDeath,
  formatPlayerAction,
  maybeRoll,
  nowIso,
  snapshotOf,
  splitSentences,
  splitStoryAndChoices,
  uid,
} from "./engine";
import type { ActionMode, Adventure, Library, Provider, Settings, Turn, World } from "./types";
import { STARTER_WORLDS } from "./worlds";

type View = "setup" | "library" | "wizard" | "play" | "settings";

const PROVIDER_LABEL: Record<Provider, string> = {
  demo: "Hearth demo narrator",
  ollama: "Ollama (local)",
  openai: "OpenAI",
  xai: "xAI Grok",
  anthropic: "Anthropic Claude",
  custom: "Custom OpenAI-compatible",
};

function emptyLibrary(): Library {
  return { settings: defaultSettings(), adventures: [], customWorlds: [] };
}

export default function App() {
  const [library, setLibrary] = useState<Library>(emptyLibrary);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("setup");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ollama, setOllama] = useState<{ running: boolean; models: string[] }>({ running: false, models: [] });
  const [secrets, setSecrets] = useState<Record<string, boolean | string>>({});
  const [banner, setBanner] = useState("");

  const adventure = library.adventures.find((item) => item.id === activeId) || null;
  const worlds = useMemo(() => [...STARTER_WORLDS, ...library.customWorlds], [library.customWorlds]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!window.emberlore) {
        setBanner("Emberlore runs as a desktop app. Launch it with npm start.");
        setReady(true);
        return;
      }
      const saved = (await window.emberlore.loadLibrary()) as Library | null;
      const next = saved?.settings
        ? {
            ...saved,
            settings: { ...defaultSettings(), ...saved.settings },
            adventures: (saved.adventures || []).map((adventure) => ({
              ...adventure,
              summaryThrough: adventure.summaryThrough || 0,
              worldBlurb: adventure.worldBlurb || "",
              opening: adventure.opening || adventure.turns?.find((turn) => turn.kind === "story")?.text || "",
              allowRespawn: Boolean(adventure.allowRespawn),
              ended: adventure.ended || null,
            })),
          }
        : emptyLibrary();
      if (!cancelled) {
        setLibrary(next);
        setView(next.settings.firstRunDone ? "library" : "setup");
        setReady(true);
      }
      const detected = await window.emberlore.detectOllama();
      const status = await window.emberlore.secretStatus();
      if (!cancelled) {
        setOllama(detected);
        setSecrets(status);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready || !window.emberlore) return;
    const handle = window.setTimeout(() => {
      window.emberlore.saveLibrary(library);
    }, 250);
    return () => window.clearTimeout(handle);
  }, [library, ready]);

  function updateSettings(patch: Partial<Settings>) {
    setLibrary((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  }

  function updateAdventure(id: string, recipe: (adventure: Adventure) => Adventure) {
    setLibrary((current) => ({
      ...current,
      adventures: current.adventures.map((item) => (item.id === id ? { ...recipe(item), updatedAt: nowIso() } : item)),
    }));
  }

  function startWorld(world: World) {
    const created = adventureFromWorld(world, "Traveler", library.settings.rpgDefault, library.settings.respawnDefault);
    setLibrary((current) => ({ ...current, adventures: [created, ...current.adventures] }));
    setActiveId(created.id);
    setView("play");
  }

  if (!ready) {
    return (
      <div className="boot">
        <img src="./icon.png" alt="" />
        <p>Lighting the page…</p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="titlebar">
        <div className="brand">
          <img src="./icon.png" alt="" />
          <div>
            <strong>Emberlore</strong>
            <span>Stories that answer back</span>
          </div>
        </div>
        <nav>
          <button className={view === "library" ? "active" : ""} onClick={() => setView("library")}>
            Library
          </button>
          <button className={view === "wizard" ? "active" : ""} onClick={() => setView("wizard")}>
            New world
          </button>
          <button className={view === "settings" ? "active" : ""} onClick={() => setView("settings")}>
            Settings
          </button>
        </nav>
      </header>
      {banner ? <div className="banner">{banner}</div> : null}
      {view === "setup" ? (
        <Setup
          ollama={ollama}
          settings={library.settings}
          onDetect={async () => setOllama(await window.emberlore.detectOllama())}
          onChoose={(patch) => {
            updateSettings({ ...patch, firstRunDone: true });
            setView("library");
          }}
        />
      ) : null}
      {view === "library" ? (
        <LibraryView
          adventures={library.adventures}
          worlds={worlds}
          onOpen={(id) => {
            setActiveId(id);
            setView("play");
          }}
          onStart={startWorld}
          onDelete={(id) =>
            setLibrary((current) => ({ ...current, adventures: current.adventures.filter((item) => item.id !== id) }))
          }
          onImport={async () => {
            const result = await window.emberlore.importAdventure();
            if (!result.ok || !result.data) return;
            const imported = result.data as Adventure;
            imported.id = uid("adv");
            setLibrary((current) => ({ ...current, adventures: [imported, ...current.adventures] }));
          }}
        />
      ) : null}
      {view === "wizard" ? (
        <Wizard
          settings={library.settings}
          onCreated={(world) => {
            setLibrary((current) => ({ ...current, customWorlds: [world, ...current.customWorlds] }));
            startWorld(world);
          }}
        />
      ) : null}
      {view === "settings" ? (
        <SettingsView
          settings={library.settings}
          secrets={secrets}
          ollama={ollama}
          onChange={updateSettings}
          onSecrets={async () => setSecrets(await window.emberlore.secretStatus())}
          onDetect={async () => setOllama(await window.emberlore.detectOllama())}
        />
      ) : null}
      {view === "play" && adventure ? (
        <PlayView
          adventure={adventure}
          settings={library.settings}
          worldTitle={worlds.find((world) => world.id === adventure.worldId)?.title || adventure.title}
          onChange={(recipe) => updateAdventure(adventure.id, recipe)}
          onSettings={updateSettings}
          onBack={() => setView("library")}
        />
      ) : null}
    </div>
  );
}

function Setup({
  ollama,
  settings,
  onDetect,
  onChoose,
}: {
  ollama: { running: boolean; models: string[] };
  settings: Settings;
  onDetect: () => void;
  onChoose: (patch: Partial<Settings>) => void;
}) {
  return (
    <main className="setup">
      <section className="hero-card">
        <p className="eyebrow">First lighting</p>
        <h1>Welcome to Emberlore</h1>
        <p>
          Emberlore is a private desktop home for interactive fiction. You type what you do. The narrator writes what
          happens next, reads it aloud, and offers a few possible moves. Your adventures stay on this Mac.
        </p>
        <div className="setup-grid">
          <article>
            <h2>Local and free</h2>
            <p>
              {ollama.running
                ? `Ollama is running with ${ollama.models.length} model${ollama.models.length === 1 ? "" : "s"}.`
                : "Ollama was not detected. Install it from ollama.com, pull a model, then check again."}
            </p>
            <button onClick={onDetect}>Check for Ollama</button>
            <button
              className="primary"
              disabled={!ollama.running}
              onClick={() => onChoose({ provider: "ollama", model: ollama.models[0] || "llama3.2" })}
            >
              Use Ollama
            </button>
          </article>
          <article>
            <h2>Your own key</h2>
            <p>
              Grok, OpenAI, Claude, or an OpenRouter-style endpoint. Keys are stored with the macOS Keychain, never in
              the project.
            </p>
            <button className="primary" onClick={() => onChoose({ provider: "xai", model: "grok-4.7" })}>
              Set up a cloud model later
            </button>
          </article>
          <article>
            <h2>Try the hearth</h2>
            <p>
              A built-in demo narrator lets you learn the desk, the voice, and the suggested actions before you connect
              a model.
            </p>
            <button
              className="primary"
              onClick={() => onChoose({ provider: "demo", model: settings.model || "emberlore-demo" })}
            >
              Begin with the demo narrator
            </button>
          </article>
        </div>
      </section>
    </main>
  );
}

function LibraryView({
  adventures,
  worlds,
  onOpen,
  onStart,
  onDelete,
  onImport,
}: {
  adventures: Adventure[];
  worlds: World[];
  onOpen: (id: string) => void;
  onStart: (world: World) => void;
  onDelete: (id: string) => void;
  onImport: () => void;
}) {
  return (
    <main className="library">
      <section>
        <div className="section-head">
          <h1>Your adventures</h1>
          <button onClick={onImport}>Import</button>
        </div>
        {adventures.length === 0 ? (
          <p className="muted">No adventures yet. Choose a world below and the first page will open.</p>
        ) : null}
        <div className="adventure-list">
          {adventures.map((adventure) => (
            <article key={adventure.id} className="adventure-row">
              <button className="linkish" onClick={() => onOpen(adventure.id)}>
                <strong>{adventure.title}</strong>
                <span>
                  {adventure.genre} · {adventure.turns.length} passages ·{" "}
                  {new Date(adventure.updatedAt).toLocaleString()}
                </span>
              </button>
              <button onClick={() => onDelete(adventure.id)}>Delete</button>
            </article>
          ))}
        </div>
      </section>
      <section>
        <h1>Worlds</h1>
        <div className="world-grid">
          {worlds.map((world) => (
            <article key={world.id} className="world-card">
              <p className="eyebrow">{world.genre}</p>
              <h2>{world.title}</h2>
              <p>{world.blurb}</p>
              <button className="primary" onClick={() => onStart(world)}>
                Open this world
              </button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function Wizard({ settings, onCreated }: { settings: Settings; onCreated: (world: World) => void }) {
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("Fantasy");
  const [premise, setPremise] = useState("");
  const [allowRespawn, setAllowRespawn] = useState(Boolean(settings.respawnDefault));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createWorld() {
    setBusy(true);
    setError("");
    const fallback: World = {
      id: uid("world"),
      title: title || "Untitled world",
      genre,
      blurb: premise || "A world you named, waiting for its first page.",
      opening: `${premise || "The road ahead is quiet."}\n\nYou stand at the beginning of ${title || "this story"}. The next choice is yours.`,
      plotEssentials: premise || title,
      authorsNote: "Write in second person, present tense. Keep the tone consistent with the premise.",
      cards: [],
      characters: [],
      inventory: [],
      suggestions: fallbackChoices(),
      allowRespawn,
      custom: true,
    };
    try {
      if (settings.provider === "demo") {
        onCreated(fallback);
        return;
      }
      const requestId = uid("wiz");
      let raw = "";
      const stop = window.emberlore.onLlmChunk((chunk) => {
        if (chunk.requestId === requestId) raw += chunk.text;
      });
      const result = await window.emberlore.streamChat({
        requestId,
        kind: "world",
        label: "World draft",
        model: settings.model,
        temperature: settings.temperature,
        settings,
        messages: [
          {
            role: "system",
            content:
              "Create an original interactive-fiction opening. Reply with plain sections labeled TITLE, BLURB, OPENING, ESSENTIALS, NOTE, and SUGGESTIONS. Suggestions should be four short lines.",
          },
          { role: "user", content: `Title: ${title}\nGenre: ${genre}\nPremise: ${premise}` },
        ],
        sections: [
          {
            id: "instructions",
            label: "Narrator instructions",
            text: "Create an original interactive-fiction opening.",
            tokens: 12,
          },
          {
            id: "action",
            label: "Player input",
            text: `Title: ${title}\nGenre: ${genre}\nPremise: ${premise}`,
            tokens: Math.ceil((title.length + genre.length + premise.length) / 3.6),
          },
        ],
      });
      stop();
      if (!result.ok) throw new Error(result.error || "The model did not answer.");
      const section = (label: string) => {
        const match = raw.match(new RegExp(`${label}:\\s*([\\s\\S]*?)(?=\\n[A-Z]+:|$)`));
        return match ? match[1].trim() : "";
      };
      const suggestions = section("SUGGESTIONS")
        .split("\n")
        .map((line) => line.replace(/^\s*[-*]\s*/, "").trim())
        .filter(Boolean)
        .slice(0, 4);
      onCreated({
        ...fallback,
        title: section("TITLE") || fallback.title,
        blurb: section("BLURB") || fallback.blurb,
        opening: section("OPENING") || fallback.opening,
        plotEssentials: section("ESSENTIALS") || fallback.plotEssentials,
        authorsNote: section("NOTE") || fallback.authorsNote,
        suggestions: suggestions.length ? suggestions : fallback.suggestions,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      onCreated(fallback);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wizard">
      <h1>Draft a world</h1>
      <p className="muted">
        Name a place, choose a genre, and describe the first trouble. Emberlore will open a playable first page.
      </p>
      <label>
        Title
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="The Glass Orchard" />
      </label>
      <label>
        Genre
        <input value={genre} onChange={(event) => setGenre(event.target.value)} />
      </label>
      <label>
        Premise
        <textarea
          value={premise}
          onChange={(event) => setPremise(event.target.value)}
          rows={6}
          placeholder="Who are you, and what has just gone wrong?"
        />
      </label>
      <label className="check">
        <input type="checkbox" checked={allowRespawn} onChange={(event) => setAllowRespawn(event.target.checked)} />
        Allow respawning after death
      </label>
      {error ? <p className="error">{error}</p> : null}
      <button className="primary" disabled={busy || !premise.trim()} onClick={createWorld}>
        {busy ? "Writing the first page…" : "Create and play"}
      </button>
    </main>
  );
}

function SettingsView({
  settings,
  secrets,
  ollama,
  onChange,
  onSecrets,
  onDetect,
}: {
  settings: Settings;
  secrets: Record<string, boolean | string>;
  ollama: { running: boolean; models: string[] };
  onChange: (patch: Partial<Settings>) => void;
  onSecrets: () => void;
  onDetect: () => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [models, setModels] = useState<string[]>([]);

  async function saveKey(name: string) {
    await window.emberlore.setSecret(name, drafts[name] || "");
    setDrafts((current) => ({ ...current, [name]: "" }));
    onSecrets();
  }

  return (
    <main className="settings">
      <h1>Settings</h1>
      <section>
        <h2>Narrator</h2>
        <label>
          Provider
          <select
            value={settings.provider}
            onChange={(event) => onChange({ provider: event.target.value as Provider })}
          >
            {Object.entries(PROVIDER_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Model
          <input value={settings.model} onChange={(event) => onChange({ model: event.target.value })} />
        </label>
        <div className="row">
          <button
            onClick={async () => {
              setModels(await window.emberlore.listModels(settings.provider));
            }}
          >
            List models
          </button>
          <button onClick={onDetect}>{ollama.running ? "Ollama is running" : "Check Ollama"}</button>
        </div>
        {models.length ? (
          <div className="chips">
            {models.map((model) => (
              <button key={model} onClick={() => onChange({ model })}>
                {model}
              </button>
            ))}
          </div>
        ) : null}
        <label>
          Custom endpoint
          <input value={settings.customBaseUrl} onChange={(event) => onChange({ customBaseUrl: event.target.value })} />
        </label>
        <label>
          Ollama context size
          <select
            value={settings.numCtx || 16384}
            onChange={(event) => onChange({ numCtx: Number(event.target.value) })}
          >
            {[4096, 8192, 16384, 32768, 65536].map((value) => (
              <option key={value} value={value}>
                {value.toLocaleString()} tokens
              </option>
            ))}
          </select>
        </label>
        <p className="muted">
          Emberlore sends this as Ollama’s num_ctx on every request. 16,384 is a sensible default on an 18 GB Mac with a
          model like mistral-nemo. A larger context uses more memory. If the Mac starts swapping, lower this.
        </p>
        <label>
          Cloud context budget
          <input
            type="number"
            min={4096}
            step={1024}
            value={settings.cloudContext || 0}
            onChange={(event) => onChange({ cloudContext: Number(event.target.value) })}
          />
        </label>
        <p className="muted">
          Leave the cloud budget at 0 to use a large default for that provider. Emberlore keeps the world setup, plot
          essentials, story cards, and summary, then fills the rest with recent turns.
        </p>
        <label>
          Temperature
          <input
            type="range"
            min={0.2}
            max={1.4}
            step={0.05}
            value={settings.temperature}
            onChange={(event) => onChange({ temperature: Number(event.target.value) })}
          />
        </label>
      </section>
      <section>
        <h2>Keys</h2>
        <p className="muted">
          Stored on this Mac with {String(secrets.encryption || "local protection")}. Leave a field blank to keep the
          saved key.
        </p>
        {[
          ["xai", "xAI / Grok"],
          ["openai", "OpenAI"],
          ["anthropic", "Anthropic"],
          ["custom", "Custom endpoint"],
          ["elevenlabs", "ElevenLabs"],
          ["openaiImage", "OpenAI images, if different"],
        ].map(([name, label]) => (
          <label key={name}>
            {label} {secrets[name] ? "· saved" : ""}
            <div className="row">
              <input
                type="password"
                value={drafts[name] || ""}
                onChange={(event) => setDrafts((current) => ({ ...current, [name]: event.target.value }))}
                placeholder={secrets[name] ? "Saved" : "Paste key"}
              />
              <button onClick={() => saveKey(name)}>Save</button>
            </div>
          </label>
        ))}
      </section>
      <section>
        <h2>Voice</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.ttsEnabled}
            onChange={(event) => onChange({ ttsEnabled: event.target.checked })}
          />
          Narration on
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.ttsAuto}
            onChange={(event) => onChange({ ttsAuto: event.target.checked })}
          />
          Read each new passage aloud
        </label>
        <label>
          Voice source
          <select
            value={settings.ttsProvider}
            onChange={(event) => onChange({ ttsProvider: event.target.value as Settings["ttsProvider"] })}
          >
            <option value="system">macOS voices, offline</option>
            <option value="openai">OpenAI voices</option>
            <option value="elevenlabs">ElevenLabs</option>
          </select>
        </label>
        <label>
          Speed
          <input
            type="range"
            min={0.7}
            max={1.6}
            step={0.05}
            value={settings.ttsSpeed}
            onChange={(event) => onChange({ ttsSpeed: Number(event.target.value) })}
          />
        </label>
      </section>
      <section>
        <h2>Play</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.rpgDefault}
            onChange={(event) => onChange({ rpgDefault: event.target.checked })}
          />
          Start new adventures with dice and stats
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.respawnDefault}
            onChange={(event) => onChange({ respawnDefault: event.target.checked })}
          />
          Start new adventures with respawning allowed
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.imagesEnabled}
            onChange={(event) => onChange({ imagesEnabled: event.target.checked })}
          />
          Allow optional scene images
        </label>
      </section>
    </main>
  );
}

function PlayView({
  adventure,
  settings,
  worldTitle,
  onChange,
  onSettings,
  onBack,
}: {
  adventure: Adventure;
  settings: Settings;
  worldTitle: string;
  onChange: (recipe: (adventure: Adventure) => Adventure) => void;
  onSettings: (patch: Partial<Settings>) => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<ActionMode>("do");
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState<"memory" | "cards" | "cast" | "pack">("memory");
  const [spoken, setSpoken] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [systemVoices, setSystemVoices] = useState<Array<{ name: string; id: string }>>([]);
  const requestRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const storyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    window.emberlore?.systemVoices().then(setSystemVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  useEffect(() => {
    storyRef.current?.scrollTo({ top: storyRef.current.scrollHeight, behavior: "smooth" });
  }, [adventure.turns.length, streaming]);

  useEffect(() => {
    const opening = [...adventure.turns].reverse().find((turn) => turn.kind === "story");
    if (opening && settings.ttsEnabled && settings.ttsAuto) speakText(opening.text);
    return () => stopSpeech();
    // Read the opening page when an adventure is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adventure.id]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        submit(draft);
      }
      if (!typing && event.key === " ") {
        event.preventDefault();
        toggleSpeak();
      }
      if (!typing && ["1", "2", "3", "4"].includes(event.key)) {
        const choice = adventure.suggestions[Number(event.key) - 1];
        if (choice) chooseSuggestion(choice);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function pushUndo(current: Adventure): Adventure {
    return { ...current, undo: [...current.undo.slice(-40), snapshotOf(current)], redo: [] };
  }

  function undo() {
    onChange((current) => {
      const previous = current.undo.at(-1);
      if (!previous) return current;
      return { ...current, ...previous, undo: current.undo.slice(0, -1), redo: [...current.redo, snapshotOf(current)] };
    });
  }

  function redo() {
    onChange((current) => {
      const next = current.redo.at(-1);
      if (!next) return current;
      return { ...current, ...next, redo: current.redo.slice(0, -1), undo: [...current.undo, snapshotOf(current)] };
    });
  }

  async function generate(nextAdventure: Adventure, actionMode: ActionMode, actionText: string, diceNote: string) {
    setBusy(true);
    setError("");
    setStreaming("");
    const requestId = uid("req");
    requestRef.current = requestId;
    let raw = "";
    const stop = window.emberlore.onLlmChunk((chunk) => {
      if (chunk.requestId !== requestId) return;
      raw += chunk.text;
      const cut = ["%%CHOICES%%", "%%ENDING%%"].map((marker) => raw.indexOf(marker)).filter((index) => index >= 0);
      const visible = cut.length ? raw.slice(0, Math.min(...cut)) : raw;
      setStreaming(visible);
    });
    const built = buildNarratorPrompt(nextAdventure, worldTitle, actionMode, actionText, diceNote, settings);
    const result = await window.emberlore.streamChat({
      requestId,
      kind: "narrator",
      label: "Narrator turn",
      model: settings.model,
      temperature: settings.temperature,
      settings,
      messages: built.messages,
      sections: built.sections,
      promptTokens: built.promptTokens,
      contextLimit: built.contextLimit,
    });
    stop();
    setStreaming("");
    if (result.cancelled) {
      setBusy(false);
      return;
    }
    if (!result.ok) {
      setBusy(false);
      setError(result.error || "The narrator could not answer.");
      return;
    }
    const endingSplit = splitEnding(raw);
    const parsed = splitStoryAndChoices(endingSplit.story);
    let story = parsed.story || endingSplit.story || raw.trim();
    const declaredDeath = storyDeclaresDeath(actionMode, actionText);
    if (declaredDeath && passageReversesDeath(story)) {
      const retryId = uid("req");
      let retryRaw = "";
      const stopRetry = window.emberlore.onLlmChunk((chunk) => {
        if (chunk.requestId === retryId) retryRaw += chunk.text;
      });
      const retryPrompt = buildNarratorPrompt(
        nextAdventure,
        worldTitle,
        actionMode,
        `${actionText}\nThe player wrote this in Story mode. It is canon. The character dies. Do not rescue, reverse, or soften it.`,
        diceNote,
        settings,
      );
      await window.emberlore.streamChat({
        requestId: retryId,
        kind: "narrator",
        label: "Narrator turn",
        model: settings.model,
        temperature: settings.temperature,
        settings,
        messages: retryPrompt.messages,
        sections: retryPrompt.sections,
        promptTokens: retryPrompt.promptTokens,
        contextLimit: retryPrompt.contextLimit,
      });
      stopRetry();
      const retryEnding = splitEnding(retryRaw);
      story = retryEnding.story || story;
      if (retryEnding.ended) endingSplit.ended = retryEnding.ended;
    }
    const ended = nextAdventure.allowRespawn
      ? null
      : endingSplit.ended || (declaredDeath || passageDeclaresDeath(story) ? "death" : null);
    const storyTurn: Turn = { id: uid("turn"), kind: "story", text: story };
    const withStory = { ...nextAdventure, turns: [...nextAdventure.turns, storyTurn] };
    const fitted = buildNarratorPrompt(withStory, worldTitle, "continue", "Continue the story.", "", settings);
    const older = turnsOutsideRecent(withStory, fitted.includedTurns);
    const summary = older.length
      ? localSummary(withStory.summary, older.slice(withStory.summaryThrough || 0))
      : withStory.summary;
    onChange((current) => ({
      ...current,
      turns: withStory.turns,
      summary,
      summaryThrough: older.length,
      ended,
      suggestions: ended ? endingSuggestions() : current.suggestions,
    }));
    if (settings.ttsEnabled && settings.ttsAuto) speakText(story);
    if (settings.imagesEnabled) paintScene(storyTurn.id, story);

    const suggestionPrompt = buildSuggestionPrompt({ ...withStory, summary, ended }, story, settings);
    const suggestionId = uid("sug");
    let suggestionRaw = "";
    const stopSuggestions = window.emberlore.onLlmChunk((chunk) => {
      if (chunk.requestId === suggestionId) suggestionRaw += chunk.text;
    });
    const suggestionResult = await window.emberlore.streamChat({
      requestId: suggestionId,
      kind: "suggestions",
      label: "Suggested actions",
      model: settings.model,
      temperature: Math.min(settings.temperature, 0.7),
      settings,
      messages: suggestionPrompt.messages,
      sections: suggestionPrompt.sections,
      promptTokens: suggestionPrompt.promptTokens,
      contextLimit: suggestionPrompt.contextLimit,
    });
    stopSuggestions();
    const choices = suggestionResult.ok
      ? suggestionRaw
          .split("\n")
          .map((line) => line.replace(/^\s*[-*]\s*/, "").trim())
          .filter(Boolean)
          .slice(0, 4)
      : [];
    const usable = choices.length ? choices : fallbackChoices();
    onChange((current) => ({ ...current, suggestions: ended ? endingSuggestions() : usable }));

    if (older.length > (nextAdventure.summaryThrough || 0)) {
      const summaryPrompt = buildSummaryPrompt({ ...withStory, summary }, older, settings);
      const summaryId = uid("sum");
      let summaryRaw = "";
      const stopSummary = window.emberlore.onLlmChunk((chunk) => {
        if (chunk.requestId === summaryId) summaryRaw += chunk.text;
      });
      const summaryResult = await window.emberlore.streamChat({
        requestId: summaryId,
        kind: "summary",
        label: "Summary update",
        model: settings.model,
        temperature: 0.3,
        settings,
        messages: summaryPrompt.messages,
        sections: summaryPrompt.sections,
        promptTokens: summaryPrompt.promptTokens,
        contextLimit: summaryPrompt.contextLimit,
      });
      stopSummary();
      if (summaryResult.ok && summaryRaw.trim()) {
        onChange((current) => ({ ...current, summary: summaryRaw.trim(), summaryThrough: older.length }));
      }
    }
    setBusy(false);
  }

  async function paintScene(turnId: string, story: string) {
    try {
      const image = await window.emberlore.generateImage({
        prompt: `Cinematic illustration, no text, no letters. ${worldTitle}. ${story.slice(0, 500)}`,
      });
      onChange((current) => ({
        ...current,
        turns: current.turns.map((turn) => (turn.id === turnId ? { ...turn, image: image.dataUrl } : turn)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function restartStory() {
    onChange((current) => ({
      ...pushUndo(current),
      turns: current.turns.slice(0, 1),
      summary: "",
      summaryThrough: 0,
      ended: null,
      suggestions: current.undo[0]?.suggestions?.length ? current.undo[0].suggestions : fallbackChoices(),
    }));
  }

  function chooseSuggestion(choice: string) {
    if (adventure.ended || isEndingSuggestion(choice)) {
      if (/retry|undo/i.test(choice)) undo();
      else if (/restart/i.test(choice)) restartStory();
      else if (/new story/i.test(choice)) onBack();
      return;
    }
    submit(choice, "do");
  }

  async function submit(text: string, forcedMode?: ActionMode) {
    const actionMode = forcedMode || mode;
    const cleaned = text.trim();
    if (busy || adventure.ended) return;
    if (actionMode !== "continue" && !cleaned) return;
    const playerText = formatPlayerAction(actionMode, cleaned || "Continue", adventure.playerName);
    const diceNote = maybeRoll(adventure, cleaned);
    const playerTurn: Turn = {
      id: uid("turn"),
      kind: "player",
      mode: actionMode,
      text: playerText,
      dice: diceNote || undefined,
    };
    const nextAdventure = { ...pushUndo(adventure), turns: [...adventure.turns, playerTurn], ended: null };
    onChange(() => nextAdventure);
    setDraft("");
    await generate(nextAdventure, actionMode, playerText, diceNote);
  }

  async function retry(note = "") {
    const lastStoryIndex = [...adventure.turns]
      .map((turn, index) => ({ turn, index }))
      .reverse()
      .find((item) => item.turn.kind === "story")?.index;
    if (lastStoryIndex == null || busy) return;
    const prior = adventure.turns.slice(0, lastStoryIndex);
    const lastPlayer = [...prior].reverse().find((turn) => turn.kind === "player");
    const nextAdventure = { ...pushUndo(adventure), turns: prior, ended: null };
    onChange(() => nextAdventure);
    await generate(
      nextAdventure,
      lastPlayer?.mode || "continue",
      `${lastPlayer?.text || "Continue the story."}${note ? `\nRetry note: ${note}` : ""}`,
      lastPlayer?.dice || "",
    );
  }

  function stopSpeech() {
    window.speechSynthesis.cancel();
    audioRef.current?.pause();
    window.emberlore.systemStop();
    setSpeaking(false);
    setSpoken("");
  }

  function speakText(text: string) {
    if (!settings.ttsEnabled || !text.trim()) return;
    stopSpeech();
    const sentences = splitSentences(text);
    setSpeaking(true);
    if (settings.ttsProvider === "system") {
      speakSentences(sentences, 0);
      return;
    }
    window.emberlore
      .cloudSpeak({
        provider: settings.ttsProvider,
        voice: settings.ttsVoice,
        text,
        speed: settings.ttsSpeed,
      })
      .then((audio) => {
        const element = new Audio(`data:${audio.mime};base64,${audio.base64}`);
        audioRef.current = element;
        const started = Date.now();
        const total = Math.max(text.length, 1);
        element.ontimeupdate = () => {
          const ratio = element.duration
            ? element.currentTime / element.duration
            : (Date.now() - started) / (total * 60);
          const index = Math.min(sentences.length - 1, Math.floor(ratio * sentences.length));
          setSpoken(sentences[index] || "");
        };
        element.onended = () => {
          setSpeaking(false);
          setSpoken("");
        };
        element.playbackRate = settings.ttsSpeed;
        return element.play();
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
        speakSentences(sentences, 0);
      });
  }

  function speakSentences(sentences: string[], index: number) {
    if (index >= sentences.length) {
      setSpeaking(false);
      setSpoken("");
      return;
    }
    const sentence = sentences[index];
    setSpoken(sentence);
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.rate = settings.ttsSpeed;
    const voice =
      voices.find((item) => item.name === settings.ttsVoice) || voices.find((item) => item.lang.startsWith("en"));
    if (voice) utterance.voice = voice;
    utterance.onend = () => speakSentences(sentences, index + 1);
    utterance.onerror = () => {
      window.emberlore.systemSpeak({
        text: sentences.slice(index).join(" "),
        voice: settings.ttsVoice,
        speed: settings.ttsSpeed,
      });
    };
    window.speechSynthesis.speak(utterance);
  }

  function toggleSpeak() {
    if (speaking) {
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      else window.speechSynthesis.pause();
      return;
    }
    const last = [...adventure.turns].reverse().find((turn) => turn.kind === "story");
    if (last) speakText(last.text);
  }

  const latestStory = [...adventure.turns].reverse().find((turn) => turn.kind === "story");

  return (
    <main className="play">
      <section className="story-col">
        <div className="play-head">
          <button onClick={onBack}>Library</button>
          <div>
            <h1>{adventure.title}</h1>
            <p>
              {adventure.genre} · {PROVIDER_LABEL[settings.provider]}
            </p>
          </div>
          <div className="row">
            <button onClick={() => retry()}>Retry</button>
            <button disabled={Boolean(adventure.ended) || busy} onClick={() => submit("", "continue")}>
              Continue
            </button>
            <button onClick={() => window.emberlore.openPromptViewer()}>View context</button>
            <button
              onClick={() =>
                window.emberlore.exportAdventure({
                  title: adventure.title,
                  data: adventure,
                })
              }
            >
              Export
            </button>
          </div>
        </div>
        <div className="story" ref={storyRef}>
          {adventure.turns.map((turn) => (
            <article key={turn.id} className={turn.kind}>
              {turn.kind === "player" ? (
                <p className="player-line">{turn.text}</p>
              ) : (
                <StoryText text={turn.text} spoken={spoken} />
              )}
              {turn.dice ? <p className="dice">{turn.dice}</p> : null}
              {turn.image ? <img className="scene" src={turn.image} alt="" /> : null}
              {turn.kind === "story" ? (
                <button
                  className="edit"
                  onClick={() => {
                    const next = window.prompt("Edit this passage", turn.text);
                    if (next == null) return;
                    onChange((current) => ({
                      ...pushUndo(current),
                      turns: current.turns.map((item) => (item.id === turn.id ? { ...item, text: next } : item)),
                    }));
                  }}
                >
                  Edit
                </button>
              ) : null}
            </article>
          ))}
          {streaming ? (
            <article className="story streaming">
              <StoryText text={streaming} spoken="" />
            </article>
          ) : null}
          {error ? <p className="error">{error}</p> : null}
          {adventure.ended ? (
            <div className="ending">
              <h2>{adventure.ended === "death" ? "The story ends here" : "An ending"}</h2>
              <p>The last choice stands. You can step back, start over, or open a new story.</p>
              <div className="row">
                <button onClick={undo}>Retry last turn</button>
                <button onClick={restartStory}>Restart</button>
                <button onClick={onBack}>New story</button>
              </div>
            </div>
          ) : null}
        </div>
        <div className="tts-bar">
          <button onClick={toggleSpeak}>{speaking ? "Pause" : "Play"}</button>
          <button
            onClick={() => {
              if (window.speechSynthesis.paused) window.speechSynthesis.resume();
            }}
          >
            Resume
          </button>
          <button onClick={stopSpeech}>Stop</button>
          <button
            onClick={() => {
              window.speechSynthesis.cancel();
              const sentences = splitSentences(latestStory?.text || "");
              const index = Math.max(
                0,
                sentences.findIndex((sentence) => sentence === spoken),
              );
              speakSentences(sentences, Math.min(sentences.length - 1, index + 1));
            }}
          >
            Skip
          </button>
          <select value={settings.ttsVoice} onChange={(event) => onSettings({ ttsVoice: event.target.value })}>
            <option value="">Default voice</option>
            {(settings.ttsProvider === "system"
              ? voices.map((voice) => voice.name)
              : settings.ttsProvider === "openai"
                ? ["alloy", "verse", "aria", "nova"]
                : systemVoices.map((voice) => voice.name)
            ).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <label className="speed">
            Speed
            <input
              type="range"
              min={0.7}
              max={1.6}
              step={0.05}
              value={settings.ttsSpeed}
              onChange={(event) => onSettings({ ttsSpeed: Number(event.target.value) })}
            />
            <span>{settings.ttsSpeed.toFixed(2)}×</span>
          </label>
        </div>
        <div className="suggestions">
          {adventure.suggestions.map((choice, index) => (
            <button key={choice} disabled={busy} onClick={() => chooseSuggestion(choice)}>
              <kbd>{index + 1}</kbd> {choice}
            </button>
          ))}
        </div>
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault();
            submit(draft);
          }}
        >
          <div className="modes">
            {(["do", "say", "story"] as ActionMode[]).map((item) => (
              <button type="button" key={item} className={mode === item ? "active" : ""} onClick={() => setMode(item)}>
                {item}
              </button>
            ))}
          </div>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={
              mode === "say" ? "What do you say?" : mode === "story" ? "Write what happens…" : "What do you do?"
            }
            rows={3}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit(draft);
              }
            }}
          />
          <button className="primary" disabled={busy || Boolean(adventure.ended)} type="submit">
            {busy ? "Writing…" : adventure.ended ? "Story ended" : "Send"}
          </button>
        </form>
      </section>
      <aside className="side">
        <div className="modes">
          {(["memory", "cards", "cast", "pack"] as const).map((item) => (
            <button key={item} className={panel === item ? "active" : ""} onClick={() => setPanel(item)}>
              {item}
            </button>
          ))}
        </div>
        {panel === "memory" ? (
          <div className="stack">
            <label>
              Your name
              <input
                value={adventure.playerName}
                onChange={(event) => onChange((current) => ({ ...current, playerName: event.target.value }))}
              />
            </label>
            <label>
              Plot essentials
              <textarea
                value={adventure.plotEssentials}
                onChange={(event) => onChange((current) => ({ ...current, plotEssentials: event.target.value }))}
                rows={7}
              />
            </label>
            <label>
              Author's note
              <textarea
                value={adventure.authorsNote}
                onChange={(event) => onChange((current) => ({ ...current, authorsNote: event.target.value }))}
                rows={5}
              />
            </label>
            <label>
              Summary
              <textarea
                value={adventure.summary}
                onChange={(event) => onChange((current) => ({ ...current, summary: event.target.value }))}
                rows={5}
              />
            </label>
            <div className="row">
              <button onClick={undo}>Undo</button>
              <button onClick={redo}>Redo</button>
              <button
                onClick={() => {
                  const name = window.prompt("Save slot name", `Slot ${adventure.slots.length + 1}`);
                  if (!name) return;
                  onChange((current) => ({
                    ...current,
                    slots: [
                      ...current.slots,
                      { id: uid("slot"), name, savedAt: nowIso(), snapshot: snapshotOf(current) },
                    ],
                  }));
                }}
              >
                Save slot
              </button>
            </div>
            {adventure.slots.map((slot) => (
              <button
                key={slot.id}
                onClick={() =>
                  onChange((current) => ({
                    ...pushUndo(current),
                    ...slot.snapshot,
                  }))
                }
              >
                Load {slot.name}
              </button>
            ))}
          </div>
        ) : null}
        {panel === "cards" ? <CardEditor adventure={adventure} onChange={onChange} /> : null}
        {panel === "cast" ? (
          <div className="stack">
            {adventure.characters.map((character) => (
              <article key={character.id} className="mini">
                <strong>{character.name}</strong>
                <span>{character.role}</span>
                <p>{character.notes}</p>
              </article>
            ))}
            <button
              onClick={() => {
                const name = window.prompt("Character name");
                if (!name) return;
                onChange((current) => ({
                  ...current,
                  characters: [...current.characters, { id: uid("ch"), name, role: "Someone in the story", notes: "" }],
                }));
              }}
            >
              Add character
            </button>
          </div>
        ) : null}
        {panel === "pack" ? (
          <div className="stack">
            <label className="check">
              <input
                type="checkbox"
                checked={adventure.rpgEnabled}
                onChange={(event) => onChange((current) => ({ ...current, rpgEnabled: event.target.checked }))}
              />
              Dice and stats for this adventure
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={adventure.allowRespawn}
                onChange={(event) => onChange((current) => ({ ...current, allowRespawn: event.target.checked }))}
              />
              Allow respawning after death
            </label>
            {Object.entries(adventure.stats).map(([key, value]) => (
              <label key={key}>
                {key}
                <input
                  type="number"
                  value={value}
                  onChange={(event) =>
                    onChange((current) => ({
                      ...current,
                      stats: { ...current.stats, [key]: Number(event.target.value) },
                    }))
                  }
                />
              </label>
            ))}
            <label>
              Inventory, one item per line
              <textarea
                rows={6}
                value={adventure.inventory.join("\n")}
                onChange={(event) =>
                  onChange((current) => ({
                    ...current,
                    inventory: event.target.value
                      .split("\n")
                      .map((item) => item.trim())
                      .filter(Boolean),
                  }))
                }
              />
            </label>
          </div>
        ) : null}
      </aside>
    </main>
  );
}

function StoryText({ text, spoken }: { text: string; spoken: string }) {
  const sentences = splitSentences(text);
  return (
    <p className="story-text">
      {sentences.map((sentence, index) => (
        <span key={`${sentence}-${index}`} className={spoken && sentence === spoken ? "spoken" : ""}>
          {sentence}{" "}
        </span>
      ))}
    </p>
  );
}

function CardEditor({
  adventure,
  onChange,
}: {
  adventure: Adventure;
  onChange: (recipe: (adventure: Adventure) => Adventure) => void;
}) {
  return (
    <div className="stack">
      {adventure.cards.map((card) => (
        <article key={card.id} className="mini">
          <input
            value={card.name}
            onChange={(event) =>
              onChange((current) => ({
                ...current,
                cards: current.cards.map((item) =>
                  item.id === card.id ? { ...item, name: event.target.value } : item,
                ),
              }))
            }
          />
          <input
            value={card.keys}
            onChange={(event) =>
              onChange((current) => ({
                ...current,
                cards: current.cards.map((item) =>
                  item.id === card.id ? { ...item, keys: event.target.value } : item,
                ),
              }))
            }
          />
          <textarea
            rows={3}
            value={card.entry}
            onChange={(event) =>
              onChange((current) => ({
                ...current,
                cards: current.cards.map((item) =>
                  item.id === card.id ? { ...item, entry: event.target.value } : item,
                ),
              }))
            }
          />
        </article>
      ))}
      <button
        onClick={() =>
          onChange((current) => ({
            ...current,
            cards: [...current.cards, { id: uid("card"), name: "New card", keys: "", entry: "", alwaysOn: false }],
          }))
        }
      >
        Add story card
      </button>
    </div>
  );
}
