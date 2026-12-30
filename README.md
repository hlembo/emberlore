<p align="center">
  <img src="docs/images/banner.png" alt="Emberlore, stories that answer back" width="860" />
</p>

<p align="center">
  A local desktop home for AI interactive fiction. Play with Ollama, or bring your own cloud key.
</p>

<p align="center">
  <a href="https://github.com/hlembo/emberlore/actions/workflows/ci.yml"><img src="https://github.com/hlembo/emberlore/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/hlembo/emberlore/releases"><img src="https://img.shields.io/github/v/release/hlembo/emberlore?label=release" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/hlembo/emberlore" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey" alt="Platform: macOS and Windows" />
  <img src="https://img.shields.io/badge/Ollama-local%20models-black" alt="Works with Ollama" />
</p>

Emberlore is an original desktop story adventure. You type what you do, say, or write. A narrator continues the scene, reads it aloud, and offers a few possible moves. Adventures, memory, and keys stay on your computer.

It is not affiliated with AI Dungeon or any other story service.

![Emberlore play screen during a Lantern Road adventure](docs/images/play.png)

![A short play session, from suggested actions through an ending](docs/images/play.gif)

## Features

- **Local narrator.** Connect [Ollama](https://ollama.com) and play offline. Emberlore sends the context window you choose, so a long story is not silently cut to Ollama's smaller default.
- **Do, Say, and Story.** Free text is the main control. Story mode is canon: if you write that the character dies, the character dies.
- **Consequences.** Reckless actions can fail. Death or another real ending opens Retry last turn, Restart, and New story, unless you allow respawning.
- **Suggested actions.** Four options are generated again each turn from the latest passage, your recent choices, and the summary. They follow the style of play.
- **Memory you can inspect.** World setup, story cards, plot essentials, the author's note, and a running summary stay in the prompt. **View context** opens a separate prompt viewer.
- **Voice.** One in-app narrator reads the story passage, with play, pause, stop, skip, voice, and speed.
- **A desk for long stories.** Starter worlds, a world wizard, save slots, undo, retry, edit, export, and optional dice, stats, and scene images.
- **Your keys stay local.** Cloud keys use the operating system keychain when it is available. The repository ships with no keys.

![Prompt viewer showing a suggestion request after a Story-mode death](docs/images/prompt-viewer.png)

## Quick start with Ollama

1. Install [Ollama](https://ollama.com) and start it.
2. Pull a model:

```bash
ollama pull mistral-nemo
```

3. Download the latest installer from [Releases](https://github.com/hlembo/emberlore/releases).
4. Open Emberlore. The first-run screen checks for Ollama. Choose **Ollama (local)** and the model name `mistral-nemo`.

On an 18 GB Mac, `mistral-nemo` with a 16,384-token context is a sensible starting point. If the machine starts swapping, lower the context size in Settings.

### Install the Mac build

1. Open the `.dmg` for your Mac, Apple Silicon or Intel, or unzip the matching `.zip`.
2. Drag **Emberlore** to Applications if you are using the disk image.
3. The public builds are unsigned unless a release says otherwise. In Finder, right-click **Emberlore** and choose **Open**. Confirm **Open** again if macOS asks.
4. If macOS still blocks the app, open **System Settings → Privacy & Security** and choose **Open Anyway**.

### Install the Windows build

Run the Windows installer from the same release. Windows may warn that the publisher is unknown because the build is unsigned. Choose **More info**, then **Run anyway**, if you trust the release you downloaded.

## Recommended models

These are starting points for local play, not guarantees. Leave room for the operating system, the context window, and the rest of the desktop. Emberlore's default context is 16,384 tokens.

| Memory        | Model                                         | Pull                                                 | Suggested context |
| ------------- | --------------------------------------------- | ---------------------------------------------------- | ----------------- |
| 8 GB          | Llama 3.2 3B                                  | `ollama pull llama3.2`                               | 4,096 to 8,192    |
| 16 GB         | Qwen 2.5 7B                                   | `ollama pull qwen2.5:7b`                             | 8,192             |
| 18 GB         | Mistral Nemo                                  | `ollama pull mistral-nemo`                           | 16,384            |
| 24 GB         | Mistral Nemo                                  | `ollama pull mistral-nemo`                           | 16,384 to 32,768  |
| 32 GB or more | A larger instruct model your machine can hold | See the [Ollama library](https://ollama.com/library) | 16,384 or higher  |

A larger context uses more memory. Details are in [docs/ollama.md](docs/ollama.md).

## Cloud providers

Ollama is optional. Open **Settings** and paste a key for the provider you want. Emberlore stores keys with Electron safe storage. Keys are never written into this repository.

| Provider         | Default model you can change  | Where the key comes from                               |
| ---------------- | ----------------------------- | ------------------------------------------------------ |
| xAI Grok         | `grok-4.7`                    | [console.x.ai](https://console.x.ai)                   |
| OpenAI           | any chat model you can access | [platform.openai.com](https://platform.openai.com)     |
| Anthropic Claude | `claude-sonnet-4-5`           | [console.anthropic.com](https://console.anthropic.com) |
| Custom           | whatever the endpoint serves  | OpenRouter or another OpenAI-compatible `/v1` URL      |

Set a custom endpoint to the base URL, including `/v1` when the provider expects it. Example: `https://openrouter.ai/api/v1`.

A built-in demo narrator lets you learn the desk before you connect a model.

## Play

- **Do** records an action. **Say** records speech. **Story** writes what happens.
- After each passage, Emberlore shows up to four suggested actions. Click one, or type anything else.
- **Continue** asks the narrator to move the scene. **Retry** asks for another version of the latest passage.
- **Undo** and **Redo** step through recent changes. **Edit** rewrites a passage in place.
- The side panel holds plot essentials, the author's note, a running summary, story cards, the cast, inventory, and optional dice.
- Save slots keep a branch. Autosave writes the adventure after each change.
- **View context**, or **View → Prompt Viewer** (`Command+Shift+P` or `Ctrl+Shift+P`), shows the assembled prompt.

### Voice

Narration uses one in-app voice. New passages and the opening can be read automatically. The sentence being spoken is highlighted. Suggested actions, summaries, and the prompt viewer are never read aloud. A saved voice provider from an earlier version is treated as this in-app narrator.

## Run from source

```bash
git clone https://github.com/hlembo/emberlore.git
cd emberlore
npm install
npm start
```

More detail is in [docs/building.md](docs/building.md). The prompt budget is described in [docs/prompt-pipeline.md](docs/prompt-pipeline.md), and the desktop layout is in [docs/architecture.md](docs/architecture.md).

## FAQ

**Does Emberlore include a model?**
No. Install Ollama and pull a model, or add your own cloud key. The demo narrator is only for learning the interface.

**Why did a long story forget the opening?**
Version 1.1.0 keeps the opening, plot essentials, and summary in every request, and it sends Ollama the context size from Settings. Open the prompt viewer if a turn still looks short.

**The Mac says the app cannot be opened.**
The release build is unsigned. Right-click the app and choose **Open**.

**Where are adventures and keys stored?**
In Emberlore's application data folder on this computer. Keys use the system keychain when Electron safe storage is available.

**Can the character die?**
Yes. Story mode is canon, and a reckless action can fail. Unless respawning is on, death ends the run and offers Retry last turn, Restart, or New story.

**Does Emberlore send my stories anywhere?**
A cloud model receives the context needed to write the next passage. Ollama and the demo narrator keep that context on the machine, aside from whatever Ollama itself does locally. Emberlore has no account and no telemetry.

## Roadmap

- Signed and notarized Mac builds, and a signed Windows installer, once certificates are available.
- Linux packages.
- More starter worlds and a richer world wizard.
- Optional local neural voices, still with the offline system voices as the default.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security reports belong in [SECURITY.md](SECURITY.md), not in a public issue.

## Credits

Emberlore is maintained by [Henry Lembo](https://github.com/hlembo).

It is built with [Electron](https://www.electronjs.org/), [React](https://react.dev/), [Vite](https://vite.dev/), and [TypeScript](https://www.typescriptlang.org/). Local models are served by [Ollama](https://ollama.com). The community standards follow the [Contributor Covenant](https://www.contributor-covenant.org/).

Research notes from the first design pass are in [RESEARCH.md](RESEARCH.md). Product names mentioned there belong to their owners.

## License

[MIT](LICENSE) © 2026 Henry Lembo
