import { createClient } from '@supabase/supabase-js';

const hasSupabaseEnv = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

if (!hasSupabaseEnv) {
  const message =
    '[SoloFlow Supabase] SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY no están definidos. Configure estas variables en .env';
  if (process.env.NODE_ENV === 'production') {
    throw new Error(message);
  }
  console.warn(message);
}

const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-role-key';

export const supabase = createClient(supabaseUrl, supabaseKey);
