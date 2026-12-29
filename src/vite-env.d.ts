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
  cloudSpeak: (payload: unknown) => Promise<{ mime: string; base64: string }>;
  systemVoices: () => Promise<Array<{ name: string; lang: string; id: string }>>;
  systemSpeak: (payload: unknown) => Promise<{ ok: boolean; error?: string }>;
  systemStop: () => Promise<boolean>;
  onSystemTts: (handler: (data: { type: string }) => void) => () => void;
  generateImage: (payload: unknown) => Promise<{ dataUrl: string }>;
  exportAdventure: (payload: unknown) => Promise<{ ok: boolean; path?: string }>;
  importAdventure: () => Promise<{ ok: boolean; data?: unknown }>;
  openExternal: (url: string) => Promise<boolean>;
  platform: string;
}

interface Window {
  emberlore: EmberloreApi;
}
