# Changelog

All notable changes to Emberlore are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-29

### Added

- Ollama requests now send `options.num_ctx`. The default context window is 16,384 tokens, and Settings can change it.
- A token budget keeps world setup, characters, triggered story cards, plot essentials, the author's note, and the running summary in every narrator request. Recent turns fill the remaining room.
- The running summary updates when older turns fall out of the recent window, and it keeps the start of the story.
- **View context** and **View → Prompt Viewer** open a separate window with the last 20 requests, labeled prompt sections, token counts, request options, raw JSON, and the streamed reply. Narrator, suggestion, and summary requests are labeled.
- Death or another real ending writes a final passage and shows Retry last turn, Restart, and New story.
- A respawn toggle for an adventure, a drafted world, and new stories in Settings.
- Suggested actions are generated again each turn from the latest passage, recent player inputs, and the summary.

### Changed

- The narrator treats Story mode as canon. If the player writes that the character dies, the character dies.
- Reckless or foolish actions can fail, and the narrator is told not to rescue the player or bias the story toward a safe result.
- After an ending, suggestions switch to ending options and no longer offer ordinary actions such as running away.
- Cloud providers use the same context budget as Ollama.

### Fixed

- Early story facts no longer fall out of the prompt after a handful of turns.
- Ollama no longer silently stays on its 4,096-token default when Emberlore meant to send a larger window.

## [1.0.0] - 2026-12-29

### Added

- First desktop release of Emberlore: Do, Say, and Story input, suggested actions, offline narration, starter worlds, story cards, save slots, and optional cloud models.

[1.1.0]: https://github.com/hlembo/emberlore/releases/tag/v1.1.0
[1.0.0]: https://github.com/hlembo/emberlore/releases/tag/v1.0.0
