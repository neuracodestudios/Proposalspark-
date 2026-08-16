/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'live' routes AI calls through /api/ai-complete; anything else uses MockProvider. */
  readonly VITE_AI_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
