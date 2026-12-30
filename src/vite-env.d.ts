/// <reference types="vite/client" />

type SecretStatus = Record<string, boolean | string>;

interface EmberloreApi {
  loadLibrary: () => Promise<unknown>;
  saveLibrary: (data: unknown) => Promise<boolean>;
  secretStatus: () => Promise<SecretStatus>;
  setSecret: (name: string, value: string) => Promise<boolean>;
  clearSecret: (name: string) => Promise<boolean>;
  detectOllama: () => Promise<{ running: boolean; models: string[] }>;
  listModels: (provider: string) => Promise<string[]>;
  streamChat: (payload: unknown) => Promise<{ ok: boolean; error?: string; cancelled?: boolean }>;
  cancelChat: (requestId: string) => Promise<boolean>;
  onLlmChunk: (handler: (data: { requestId: string; text: string }) => void) => () => void;
  generateImage: (payload: unknown) => Promise<{ dataUrl: string }>;
  exportAdventure: (payload: unknown) => Promise<{ ok: boolean; path?: string }>;
  importAdventure: () => Promise<{ ok: boolean; data?: unknown }>;
  openExternal: (url: string) => Promise<boolean>;
  openPromptViewer: () => Promise<boolean>;
  promptHistory: () => Promise<unknown[]>;
  exportPrompt: (payload: unknown) => Promise<{ ok: boolean; path?: string }>;
  onPromptEvent: (
    handler: (event: { type: string; id?: string; text?: string; entry?: unknown }) => void,
  ) => () => void;
  platform: string;
}

interface Window {
  emberlore: EmberloreApi;
}
