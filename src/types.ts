export type Provider = "demo" | "ollama" | "openai" | "xai" | "anthropic" | "custom";
export type ActionMode = "do" | "say" | "story" | "continue";
export type VoiceProvider = "system" | "openai" | "elevenlabs";

export interface StoryCard {
  id: string;
  name: string;
  keys: string;
  entry: string;
  alwaysOn: boolean;
}

export interface Character {
  id: string;
  name: string;
  role: string;
  notes: string;
}

export interface Turn {
  id: string;
  kind: "player" | "story";
  mode?: ActionMode;
  text: string;
  dice?: string;
  image?: string;
}

export interface Snapshot {
  turns: Turn[];
  summary: string;
  inventory: string[];
  stats: Record<string, number>;
  suggestions: string[];
  plotEssentials: string;
  ended: null | "death" | "ending";
}

export interface SaveSlot {
  id: string;
  name: string;
  savedAt: string;
  snapshot: Snapshot;
}

export interface Adventure {
  id: string;
  title: string;
  worldId: string;
  genre: string;
  createdAt: string;
  updatedAt: string;
  playerName: string;
  turns: Turn[];
  summary: string;
  summaryThrough: number;
  worldBlurb: string;
  opening: string;
  plotEssentials: string;
  authorsNote: string;
  cards: StoryCard[];
  characters: Character[];
  inventory: string[];
  stats: Record<string, number>;
  rpgEnabled: boolean;
  allowRespawn: boolean;
  ended: null | "death" | "ending";
  suggestions: string[];
  slots: SaveSlot[];
  undo: Snapshot[];
  redo: Snapshot[];
}

export interface World {
  id: string;
  title: string;
  genre: string;
  blurb: string;
  opening: string;
  plotEssentials: string;
  authorsNote: string;
  cards: StoryCard[];
  characters: Character[];
  inventory: string[];
  suggestions: string[];
  allowRespawn?: boolean;
  custom?: boolean;
}

export interface Settings {
  firstRunDone: boolean;
  provider: Provider;
  model: string;
  ollamaUrl: string;
  customBaseUrl: string;
  temperature: number;
  numCtx: number;
  cloudContext: number;
  ttsEnabled: boolean;
  ttsAuto: boolean;
  ttsProvider: VoiceProvider;
  ttsVoice: string;
  ttsSpeed: number;
  imagesEnabled: boolean;
  rpgDefault: boolean;
  respawnDefault: boolean;
}

export interface Library {
  settings: Settings;
  adventures: Adventure[];
  customWorlds: World[];
}
