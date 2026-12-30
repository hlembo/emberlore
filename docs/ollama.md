# Ollama setup

Ollama runs the narrator on your computer. Emberlore does not bundle a model.

## Install

1. Download Ollama from [https://ollama.com](https://ollama.com) and install it.
2. Start Ollama. On macOS it usually sits in the menu bar. On Windows it runs in the background after install.
3. Pull a model. The recommended first model for an 18 GB machine is:

```bash
ollama pull mistral-nemo
```

4. Confirm the model is present:

```bash
ollama list
```

5. Open Emberlore, choose **Ollama (local)**, and select `mistral-nemo` or type that name.

Ollama listens on `http://127.0.0.1:11434` by default. Change the URL in Settings only if you moved the server.

## Context size

Emberlore sends `options.num_ctx` with each Ollama request. The default is 16,384 tokens.

| Memory        | Starting context                                  |
| ------------- | ------------------------------------------------- |
| 8 GB          | 4,096 to 8,192                                    |
| 16 GB         | 8,192                                             |
| 18 GB         | 16,384                                            |
| 24 GB or more | 16,384, or higher if the machine stays responsive |

A larger window lets more recent turns stay in the prompt. It also uses more memory. If the computer starts swapping, lower the context size in Settings before you change models.

## Recommended models by memory

| Memory        | Model                                           | Why                                                                      |
| ------------- | ----------------------------------------------- | ------------------------------------------------------------------------ |
| 8 GB          | `llama3.2`                                      | Small enough to leave room for the desktop and a modest context          |
| 16 GB         | `qwen2.5:7b`                                    | Stronger prose than a 3B model, still comfortable at 8,192 tokens        |
| 18 GB         | `mistral-nemo`                                  | Long-context model that fits this machine at 16,384 tokens               |
| 24 GB         | `mistral-nemo`                                  | Same model, with room to raise the context if you want more recent turns |
| 32 GB or more | a larger instruct model from the Ollama library | Use the extra memory for a stronger narrator, and watch swap             |

These are starting points. Quantization, other open apps, and the context window all change the real memory use.

## If Emberlore cannot see Ollama

- Confirm Ollama is running.
- Open `http://127.0.0.1:11434` in a browser. Ollama should answer that it is running.
- Check the URL in Emberlore Settings.
- Pull the model again if the model list is empty.
- On a managed network, a firewall can block the local port.

## Privacy

With Ollama selected, Emberlore sends the assembled prompt to the local Ollama server. It does not send that prompt to a cloud provider. Ollama's own behavior is governed by Ollama, not by Emberlore.
