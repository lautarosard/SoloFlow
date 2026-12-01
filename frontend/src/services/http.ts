import axios from 'axios';
import { env } from '../config/env';
import { isSupabaseConfigured, supabase } from './supabase';

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  // Allow up to 60s so Render free-tier cold starts complete without premature timeout.
  timeout: 60_000,
});

// Attach the active Supabase session's access token (api mode only).
http.interceptors.request.use(async (config) => {
  if (env.dataSource === 'api' && isSupabaseConfigured) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/** Extracts the backend's error message (`data.message`) from any thrown value. */
export function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ data?: { message?: string }; message?: string }>(err)) {
    return err.response?.data?.data?.message ?? err.response?.data?.message ?? fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
