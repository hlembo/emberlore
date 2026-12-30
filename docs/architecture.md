# Architecture

Emberlore is an Electron desktop app with a React interface. The renderer never talks to a model provider directly. It asks the desktop shell to stream a reply, store a key, or open a file.

## Processes

```text
React play window          Prompt viewer window
        \                       /
         \                     /
          Electron main process
           |        |        |
        library   keychain   model providers
        JSON      safeStorage  Ollama, cloud, demo
```

- `electron/main.cjs` owns windows, the application menu, local files, secret storage, and model requests.
- `electron/preload.cjs` exposes a narrow `window.emberlore` API. Context isolation stays on, and Node integration stays off.
- `src/App.tsx` is the play desk: library, wizard, settings, story, suggestions, and narration controls.
- `src/narration.ts` is the single in-app narrator. It reads one story passage at a time through the browser speech engine, and a canceled utterance cannot start another voice.
- `src/viewer.tsx` is the separate prompt viewer. It shows the last 20 requests.
- `src/context.ts` builds narrator, suggestion, and summary prompts and applies the token budget.
- `src/engine.ts` holds adventure helpers: Do/Say/Story formatting, endings, dice, and save snapshots.
- `src/worlds.ts` holds the original starter worlds.

## Local data

Adventures and settings are stored as JSON in Electron's user data folder. API keys are stored separately with `safeStorage`, which uses the macOS Keychain or the Windows credential store when that is available.

The prompt log lives in memory for the current session. It is not written into the adventure file.

## Model requests

Each play turn can produce up to three requests:

1. **Narrator turn.** Writes the next passage.
2. **Suggested actions.** A smaller request that returns four options.
3. **Summary update.** Runs only when older turns have fallen out of the recent window.

Ollama is called through its native `/api/chat` endpoint so Emberlore can set `options.num_ctx`. Cloud providers use their chat APIs. A demo narrator is built in for first-run play without a model.

## Windows

The play window is the main desk. The prompt viewer is a second `BrowserWindow`, so it can sit beside the story on a wide display. Both windows receive prompt events as a request starts, streams, and finishes.
