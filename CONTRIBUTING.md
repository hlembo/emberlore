# Contributing to Emberlore

Thank you for helping. Emberlore is a desktop app for AI interactive fiction. It talks to local Ollama models and, if the player adds a key, to cloud providers. Please keep that local-first shape intact.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- Report a bug with the bug template. Include the Emberlore version, the operating system, the model provider, and the steps that failed.
- Suggest a feature with the feature template. Say what the player is trying to do.
- Improve the docs in `docs/` or the README.
- Send a focused pull request.

## Development setup

You need Node.js 22 or newer, npm, and Git.

```bash
git clone https://github.com/hlembo/emberlore.git
cd emberlore
npm install
npm start
```

`npm start` builds the interface and opens the desktop window.

For a live renderer, run `npm run dev` in one terminal and this in another:

```bash
EMBERLORE_DEV_URL=http://127.0.0.1:5173 npx electron .
```

A local mock narrator is available when you do not want to call a real model:

```bash
npm run mock-llm
```

Then choose **Custom OpenAI-compatible**, set the endpoint to `http://127.0.0.1:8787/v1`, and set the model to `mock-narrator`.

Ollama is optional for development. To try the local path:

```bash
ollama pull mistral-nemo
```

## Checks

Run these before you open a pull request:

```bash
npm run lint
npm test
npm run typecheck
npm run build:renderer
```

`npm run format` applies Prettier. Unit tests cover prompt assembly, context budgeting, Story-mode death, suggestion prompts, and the single narrator. They do not call Ollama or a cloud API.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Keep the change focused. A bug fix and an unrelated feature belong in separate pull requests.
3. Add or update tests when you change prompt assembly, memory, endings, or suggestions.
4. Fill in the pull request template, including how you tested the change.
5. Do not commit API keys, `.env` files, adventure libraries, or installer binaries.

Maintainers may ask for a smaller change or a different approach. Please keep discussion on the pull request.

## Project layout

| Path             | What lives there                                                   |
| ---------------- | ------------------------------------------------------------------ |
| `electron/`      | Desktop shell, local storage, keychain, model requests, prompt log |
| `src/`           | React interface, prompt builder, story engine, starter worlds      |
| `src/context.ts` | Narrator, suggestion, and summary prompts, plus the token budget   |
| `tests/`         | Unit tests                                                         |
| `docs/`          | Architecture, prompt pipeline, Ollama setup, and source builds     |
| `.github/`       | CI, release workflow, and issue templates                          |

## Style

- Match the surrounding TypeScript and Electron code.
- Prefer clear names over comments that repeat the code.
- Keep player-facing text original to Emberlore.
- Do not add telemetry.

## Releases

Releases are cut from version tags such as `v1.1.0`. The release workflow builds macOS Apple Silicon, macOS Intel, and Windows installers and attaches them to the GitHub Release. Code signing is optional and is described in [docs/building.md](docs/building.md).
