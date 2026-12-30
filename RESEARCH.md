# Research: AI interactive fiction in 2026

Emberlore is an original desktop text-adventure app. This note surveys the genre AI Dungeon popularized, records what players praise and complain about, and explains which ideas Emberlore combines. Product names below refer to other companies' software. Emberlore does not copy their names, branding, art, UI text, or scenarios.

Sources consulted in December 2026 include vendor help pages and pricing write-ups, independent comparison articles, and player discussion. Figures such as context windows and prices change often; they are cited as reported at the time of research, not as guarantees.

## What the genre is

A player types anything. A language model writes the next passage. The best products add memory tools, steering controls, narration, and optional game rules so a long story stays coherent and the player stays in charge of their own character.

## Feature comparison

| Product                    | Form                   | Model choice                                                | Memory tools                                                  | Play controls                                                                 | Voice                                               | Images                       | Rules / dice                             | Local / private                                       | Notes from research                                                                                                   |
| -------------------------- | ---------------------- | ----------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------- | ---------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| AI Dungeon                 | Browser, iOS, Android  | Hosted models; context and model quality tied to paid tiers | Story Cards, Plot Essentials, Author's Note, story summary    | Do, Say, Story, Guide, Continue, Retry, Edit, Undo, Erase                     | Narration with device or AI voices, speed, autoplay | Scene images ("See")         | Light; mostly prose                      | Hosted; training opt-out reported as a player concern | Defined the genre. Free context is small. Players report loops, short replies, and the AI writing the player's lines. |
| NovelAI                    | Browser writing studio | Own storytelling models; long context on the top plan       | Lorebook with keyword triggers or Always On                   | Text Adventure mode; co-writing                                               | Built-in TTS                                        | Image generation             | No rules engine                          | Hosted; privacy-focused positioning                   | Strong prose and lorebook. Subscription. Writing tool first.                                                          |
| KoboldAI / KoboldCpp       | Local app + Lite UI    | Any GGUF model the machine can run                          | Memory, world info, author's notes, scenarios                 | Chat, adventure, instruct, story modes                                        | Depends on setup                                    | Depends on setup             | Minimal                                  | Fully local, free, no account                         | Closest offline stand-in. Setup and hardware are on the player.                                                       |
| SillyTavern                | Local front end        | Almost any local or API backend                             | World Info: keywords, recursion, budgets, chat/character lore | Character-chat first; adventure needs a narrator card                         | Many TTS providers, autoplay, voice maps            | Many image backends          | Via prompts                              | Local UI; backend is the player's choice              | Deepest lorebook control. Steep learning curve. Not a finished adventure game.                                        |
| Hidden Door                | Browser                | Hosted; models not published                                | Authored world model: characters, laws, storylines            | Suggested next beats; character side-chat; structured arcs                    | Not a headline feature                              | Illustrated worlds           | Death rules and minigames in some worlds | Hosted, filtered                                      | Coherent authored worlds. Less blank-page freedom.                                                                    |
| Infinite Worlds            | Browser                | Several hosted models                                       | Rolling summary, secret notes, tracked items                  | Free text plus suggested actions; regenerate; Storyteller Mode to edit a turn | Not a headline feature                              | Illustration each turn       | Tracked skills, inventory, relationships | Hosted, credits                                       | Suggestions plus free text is a strong turn loop. Summaries can drop facts.                                           |
| Friends & Fables           | Browser                | Hosted; context not published                               | Long-term memories                                            | AI game master; edit/rewrite GM messages                                      | TTS on paid plans                                   | Characters, items, locations | D&D 5e-style combat, inventory, maps     | Hosted                                                | Best when you want rules and a party. Weaker for freeform non-fantasy.                                                |
| AI Realm                   | Hosted RPG             | Many selectable models                                      | Campaign memory, NPC cards, recaps                            | GM narration                                                                  | TTS allowances on paid tiers                        | Portraits and snapshots      | 5e-inspired sheets and dice              | Hosted                                                | Rules, voice, and images in one RPG shell.                                                                            |
| Character-style story apps | Browser / mobile       | Hosted                                                      | Lorebooks on some products                                    | Chat, suggested replies, branching Stories on some apps                       | Voice calls / TTS common                            | Avatars                      | Rare                                     | Hosted                                                | Strong at talking to a person. Weaker as a narrator-led adventure.                                                    |
| Voyage                     | Hosted RPG platform    | Hosted                                                      | World state: health, inventory, relationships                 | World building from plain language                                            | Audio narration                                     | Yes                          | Skill checks, persistent consequences    | Hosted                                                | Aims at "the rules still apply." Still early.                                                                         |
| AI Roguelite               | Steam (Windows)        | Free cloud, paid cloud, API, or local                       | Game state                                                    | RPG actions                                                                   | —                                                   | Local or cloud scene art     | Dice and plausibility checks             | Can run local                                         | One-time purchase. Windows only.                                                                                      |
| Perchance AI RPG           | Browser                | Unpublished                                                 | Light trackers                                                | Free text, stats, skill checks                                                | —                                                   | Scene images                 | Stats and checks                         | Saves in the browser                                  | Fast to try. Easy to lose saves.                                                                                      |
| DreamGen                   | Browser                | Own models; context published per plan                      | Scenario lore                                                 | Multi-character scenarios                                                     | —                                                   | —                            | Light                                    | Hosted                                                | Scenario role-play between a writing studio and a GM.                                                                 |
| Everweave                  | iOS, Android, web      | Unpublished                                                 | Unpublished                                                   | Class abilities, dice                                                         | —                                                   | —                            | Fantasy classes                          | Hosted                                                | Phone-first filtered RPG.                                                                                             |

## What players love

- **Blank-page freedom.** Typing any action, including a strange one, and seeing the world answer.
- **A voice for the story.** Narration, especially with autoplay, makes a text adventure feel like a session rather than a document. Friends & Fables, AI Realm, NovelAI, and AI Dungeon all treat voice as a real feature, not a novelty.
- **Suggestions when you stall.** Infinite Worlds and Hidden Door offer a few next moves without removing free text. That combination is easier to start than an empty box.
- **Memory you can edit.** Lorebooks, Story Cards, Plot Essentials, and Author's Notes are how experienced players keep names, places, and tone alive after the raw transcript no longer fits in context.
- **Repair tools.** Retry, edit, undo, and "tell the narrator what to change" matter because models drift, loop, or write the player's dialogue.
- **Worlds worth entering.** Starter scenarios and a wizard that turns a premise into a playable opening.
- **Ownership.** Local saves, export, and a model the player chooses. KoboldCpp and SillyTavern win here.
- **Stakes.** Dice, inventory, and tracked stats stop the narrator from granting every wish. Friends & Fables, Voyage, AI Roguelite, and Perchance lean on this.

## What players complain about

- **Forgetting.** NPCs lose names, dead characters return, quests vanish. This is the most repeated complaint across hosted games, and longer context is often sold as a paid upgrade.
- **The AI plays the player.** Comparisons in 2026 still find hosted adventures writing the hero's own lines and actions.
- **Loops and stalls.** Retry produces the same beat. Continue adds a sentence that does not move the scene.
- **Cost of memory and quality.** Useful context and stronger models sit behind subscriptions or credits.
- **Privacy.** Stories leaving the machine, and training defaults that players have to hunt down and switch off.
- **Setup tax.** Local tools are private and free, then ask the player to become a prompt engineer.
- **Saves that are fragile.** Browser-only storage, or adventures that cannot be exported.
- **One shape of game.** Some products are only fantasy combat. Others are only prose. Players often want both: a story that can grow teeth when they ask for dice.

## What Emberlore combines, and why

Emberlore is a Mac desktop app. Adventures stay in local files. The player picks the model: Ollama on the machine, or a cloud key they paste into Settings. No keys ship with the app.

| Idea                              | Taken from the genre pattern                                    | How Emberlore uses it                                                                                                                 |
| --------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Do / Say / Story                  | Classic hosted adventure controls                               | Free text, with those three modes, plus Continue                                                                                      |
| Suggested actions                 | Infinite Worlds, Hidden Door                                    | After each turn, 3–4 clickable moves. Typing still wins.                                                                              |
| Narration                         | AI Dungeon, NovelAI, Friends & Fables, SillyTavern              | Offline macOS voices by default. Optional OpenAI or ElevenLabs. Auto-read, play, pause, stop, skip, voice, speed, sentence highlight. |
| Lore that triggers                | NovelAI Lorebook, SillyTavern World Info, Story Cards           | Story cards fire when their keywords appear in recent text. Always-on cards stay in context.                                          |
| Always-on facts                   | Plot Essentials                                                 | A short memory the narrator sees every turn.                                                                                          |
| Tone near the latest turn         | Author's Note                                                   | A short style note, kept brief so it steers without flooding the prompt.                                                              |
| Rolling summary                   | Infinite Worlds and similar memory systems                      | Older turns compress into a summary so long adventures keep a spine.                                                                  |
| Do not write the player           | A common player demand                                          | Instructions tell the narrator to resolve the player's action and leave the next choice to the player.                                |
| Retry, undo, redo, edit, continue | Standard adventure repair kit                                   | Plus retry-with-a-note, and branching save slots.                                                                                     |
| Starter worlds and a wizard       | Hidden Door's authored openings, Infinite Worlds' world builder | Original worlds across genres, plus a wizard that drafts a new world.                                                                 |
| Light RPG                         | Friends & Fables, AI Realm, Perchance, AI Roguelite             | Optional. Stats, inventory, and a d20 check. Off by default so freeform stories stay freeform.                                        |
| Scene images                      | AI Dungeon, Infinite Worlds, NovelAI                            | Optional. Needs the player's image key. The story works without pictures.                                                             |
| Local first                       | KoboldCpp, SillyTavern                                          | Ollama, local files, keys in the macOS Keychain via Electron safe storage.                                                            |
| Streaming                         | Modern chat APIs                                                | Tokens appear as they arrive.                                                                                                         |

## What Emberlore leaves out

- Multiplayer parties and battle maps. Those are a different product.
- Licensed worlds and other companies' scenarios.
- A hosted account, a subscription, or a turn meter.
- A requirement to use one vendor's model.

## Sources

- Latitude guidebook: how to play, Plot Essentials, Author's Note (help.voyage.io), December 2026.
- ReviewAI, "9 Best AI Dungeon Alternatives in 2026," 1 December 2026.
- The AI Future, "AI Dungeon alternatives in 2026," updated 8 December 2026.
- Arcanum RPGs notes on AI Dungeon vs Infinite Worlds, Infinite Worlds memory, Story Cards, and Hidden Door.
- AI RPG Scout, Infinite Worlds review, 1 December 2026.
- Infinite Worlds wiki, game interface (suggested actions and free text).
- SillyTavern documentation: World Info and TTS.
- Player thread on r/AIDungeon, October 2026, describing loops, short replies, and memory complaints.
- xAI / Grok API docs: OpenAI-compatible chat completions and streaming.
