# Emberlore

Emberlore is a desktop home for AI interactive fiction. You type what you do. A narrator writes the next passage, reads it aloud, and offers a few possible moves. Adventures, memory, and keys stay on your computer.

This is an original app. It is not affiliated with AI Dungeon or any other story service.

## What you need

- A Mac with Apple Silicon, running a recent macOS.
- For a free private narrator: [Ollama](https://ollama.com), plus a model such as `llama3.2`.
- Or your own API key for xAI Grok, OpenAI, Anthropic Claude, or an OpenAI-compatible endpoint such as OpenRouter.

Emberlore ships with no keys. A built-in demo narrator lets you learn the desk before you connect a model.

## Install the Mac build

1. Open `Emberlore-1.0.1-arm64.dmg` or unzip `Emberlore-1.0.1-arm64-mac.zip`.
2. Drag **Emberlore** to Applications if you are using the disk image.
3. The build is unsigned. In Finder, right-click **Emberlore** and choose **Open**. Confirm **Open** again if macOS asks.
4. If macOS still blocks the app, open **System Settings → Privacy & Security** and choose **Open Anyway**.

After the first successful open, you can launch Emberlore normally.

## Run from source

```bash
npm install
npm start
```

`npm start` builds the interface and opens the desktop window.

For a live renderer during development:

```bash
npm run dev
```

In a second terminal:

```bash
EMBERLORE_DEV_URL=http://127.0.0.1:5173 npx electron .
```

## Connect a narrator

### Ollama

1. Install Ollama and start it.
2. Pull a model, for example `ollama pull llama3.2`.
3. Open Emberlore. The first-run screen checks for Ollama. You can also check again in **Settings**.
4. Choose **Ollama (local)** and pick the model name.

Ollama listens on `http://127.0.0.1:11434` by default.

Emberlore sends `options.num_ctx` on every Ollama request. The default is 16,384 tokens. You can change it in Settings. A larger context uses more memory. On an 18 GB Mac, 16,384 is a sensible starting point for a model such as mistral-nemo. If the Mac starts swapping, lower it.

Each turn keeps the world setup, including the opening scene, plus characters, triggered story cards, plot essentials, the author's note, and the running summary. Recent turns fill whatever room is left. When older turns fall out of that window, Emberlore updates the summary so early events stay available in compressed form.

**View context**, or **View → Prompt Viewer**, opens a separate window. It shows the last 20 requests, the labeled prompt sections, token counts, request options, the raw JSON, and the streamed reply.

### Cloud keys

Open **Settings** and paste a key for the provider you want. Emberlore stores keys with Electron safe storage, which uses the macOS Keychain when it is available. Keys are never written into this repository.

| Provider | Default model you can change | Where the key comes from |
| --- | --- | --- |
| xAI Grok | `grok-4.7` | [console.x.ai](https://console.x.ai) |
| OpenAI | any chat model you can access | [platform.openai.com](https://platform.openai.com) |
| Anthropic Claude | `claude-sonnet-4-5` | [console.anthropic.com](https://console.anthropic.com) |
| Custom | whatever the endpoint serves | OpenRouter or another OpenAI-compatible `/v1` URL |

Set the custom endpoint to the base URL, including `/v1` when the provider expects it. Example: `https://openrouter.ai/api/v1`.

## Play

- **Do** records an action. **Say** records speech. **Story** lets you write what happens. Story mode is canon: if you write that the character dies, the character dies.
- Consequences follow choices. A reckless action can fail, and death or another ending opens a screen with Retry last turn, Restart, and New story. Turn on respawning for an adventure if you want the story to continue after death.
- Suggested actions are generated again each turn from the latest passage, your recent choices, and the summary. They follow the style of play.
- After each passage, Emberlore shows up to four suggested actions. Click one, or type anything else.
- **Continue** asks the narrator to move the scene without a new action.
- **Retry** asks for another version of the latest passage.
- **Undo** and **Redo** step through recent changes. **Edit** rewrites a passage in place.
- The side panel holds plot essentials, the author's note, a running summary, story cards, the cast, inventory, and optional dice.
- Save slots keep a branch you can return to. Autosave writes the adventure after each change.
- **Export** and **Import** move an adventure as a JSON file.

### Voice

Narration works offline with macOS voices.

- New passages can be read automatically.
- **Play**, **Pause**, **Resume**, **Stop**, and **Skip** control the reading.
- The sentence being spoken is highlighted.
- Choose a voice and speed from the play bar or Settings.

Optional higher-quality voices use an OpenAI or ElevenLabs key. If a cloud voice fails, Emberlore falls back to a system voice.

### Optional extras

- Turn on dice and stats for an adventure. Risky actions can roll a d20, and the narrator is told the result.
- Turn on scene images in Settings. Images need an OpenAI key and are never required to play.

## Keyboard

| Shortcut | Action |
| --- | --- |
| Enter | Send the current action |
| Shift+Enter | New line in the action box |
| Command+Enter | Send |
| Command+Z | Undo |
| Command+Shift+Z | Redo |
| Space, when you are not typing | Play or pause narration |
| 1–4, when you are not typing | Choose a suggested action |

## Build installers

Mac, Apple Silicon:

```bash
npm run dist:mac
```

The disk image and zip land in `release/`.

Windows installer, from a Windows machine or the included GitHub Actions workflow:

```bash
npm run dist:win
```

The workflow `.github/workflows/build.yml` builds both a Mac artifact and a Windows installer.

## Local mock narrator

To test the custom endpoint without a cloud key:

```bash
npm run mock-llm
```

Then set the provider to **Custom OpenAI-compatible**, the endpoint to `http://127.0.0.1:8787/v1`, and the model to `mock-narrator`.

## Privacy

Adventures are stored in Emberlore's application data folder on this computer. A cloud model receives the story context needed to write the next passage. The demo narrator and Ollama keep that context on the machine, aside from whatever Ollama itself does locally.
