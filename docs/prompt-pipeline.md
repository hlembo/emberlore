# Prompt pipeline

Every narrator request is assembled from labeled sections. The prompt viewer shows those sections, their token estimates, and the total against the context limit.

## Narrator sections

1. Narrator instructions
2. World setup, including the title, genre, premise, and opening scene
3. Characters
4. Story cards triggered by the current scene
5. Plot essentials
6. Author's note
7. Running summary
8. Inventory and stats
9. Recent turns
10. Player input, including Do, Say, or Story, any dice note, and whether respawning is allowed

The fixed sections stay in the request. Recent turns fill whatever room remains after the reply reserve.

## Token budget

Emberlore estimates tokens from character length. It is a budget, not a tokenizer.

- Ollama and the demo narrator use the context size in Settings. The default is 16,384.
- Cloud providers use the cloud context setting when it is set. Otherwise Emberlore uses a provider default.
- The narrator reserves room for the reply. Suggestion and summary requests use smaller reserves.

If the recent window cannot hold the whole adventure, older turns are omitted from that window and folded into the running summary. The summary keeps the start of the story as well as later events.

## Ollama context

Ollama's own default context is smaller than Emberlore's default. Emberlore therefore sends `options.num_ctx` on every Ollama request. If that option is missing, a long prompt can lose its earliest sections.

## Agency

The narrator instructions say that player agency is absolute.

- Story mode is canon. The narrator continues from what the player wrote.
- If the player writes that the character dies, the character dies. A last-second rescue is a failed turn.
- Do actions can fail. Reckless or foolish actions get the consequences they earn.
- If respawning is off, death or another real ending finishes with `%%ENDING%%` and then `death` or `ending`.
- If respawning is on, the death still happens, and the passage says the character returns.

If a Story-mode death comes back as a survival twist, Emberlore asks once more and then treats the declared death as the ending.

## Suggestions

Suggestion requests are separate and smaller. They include:

- the latest passage
- the last few player inputs
- the running summary
- an ending marker when the story has ended

The instructions ask for four options, a mix of bold, cautious, wildcard, and scene-fit, and a match for the player's recent style. They also forbid options that contradict what just happened. After an ending, the play screen shows Retry last turn, Restart this story, Start a new story, and Undo the ending.

## Summary updates

When turns leave the recent window, Emberlore asks the model for a dense summary paragraph. If that request fails, a local summary keeps the first sentence of each older turn and preserves both the head and the tail of the combined text.
