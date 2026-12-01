/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly DATA_SOURCE?: 'mock' | 'api';
  readonly MOCK_LATENCY?: string;
  readonly API_BASE_URL?: string;
  readonly SUPABASE_URL?: string;
  readonly SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
