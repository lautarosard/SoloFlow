import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';

/** True when Supabase Auth is usable (api mode with credentials configured). */
export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabasePublishableKey);

/**
 * Supabase client for Auth. Only meaningful when `DATA_SOURCE=api`; in mock mode
 * auth is bypassed entirely (see app/auth.tsx). Placeholders keep module import
 * safe when env vars are missing.
 */
export const supabase = createClient(
  env.supabaseUrl || 'https://placeholder.supabase.co',
  env.supabasePublishableKey || 'placeholder-publishable-key',
);
