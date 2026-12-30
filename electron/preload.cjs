const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("emberlore", {
  loadLibrary: () => ipcRenderer.invoke("library:load"),
  saveLibrary: (data) => ipcRenderer.invoke("library:save", data),
  secretStatus: () => ipcRenderer.invoke("secrets:status"),
  setSecret: (name, value) => ipcRenderer.invoke("secrets:set", name, value),
  clearSecret: (name) => ipcRenderer.invoke("secrets:clear", name),
  detectOllama: () => ipcRenderer.invoke("ollama:detect"),
  listModels: (provider) => ipcRenderer.invoke("models:list", provider),
  streamChat: (payload) => ipcRenderer.invoke("llm:stream", payload),
  cancelChat: (requestId) => ipcRenderer.invoke("llm:cancel", requestId),
  onLlmChunk: (handler) => {
    const listener = (_event, data) => handler(data);
    ipcRenderer.on("llm:chunk", listener);
    return () => ipcRenderer.removeListener("llm:chunk", listener);
  },
  cloudSpeak: (payload) => ipcRenderer.invoke("tts:cloud", payload),
  systemVoices: () => ipcRenderer.invoke("tts:system-voices"),
  systemSpeak: (payload) => ipcRenderer.invoke("tts:system-speak", payload),
  systemStop: () => ipcRenderer.invoke("tts:system-stop"),
  onSystemTts: (handler) => {
    const listener = (_event, data) => handler(data);
    ipcRenderer.on("tts:system-event", listener);
    return () => ipcRenderer.removeListener("tts:system-event", listener);
  },
  generateImage: (payload) => ipcRenderer.invoke("image:generate", payload),
  exportAdventure: (payload) => ipcRenderer.invoke("adventure:export", payload),
  importAdventure: () => ipcRenderer.invoke("adventure:import"),
  openExternal: (url) => ipcRenderer.invoke("shell:open", url),
  openPromptViewer: () => ipcRenderer.invoke("prompt:open"),
  promptHistory: () => ipcRenderer.invoke("prompt:history"),
  exportPrompt: (payload) => ipcRenderer.invoke("prompt:export", payload),
  onPromptEvent: (handler) => {
    const listener = (_event, data) => handler(data);
    ipcRenderer.on("prompt:event", listener);
    return () => ipcRenderer.removeListener("prompt:event", listener);
  },
  platform: process.platform,
});
