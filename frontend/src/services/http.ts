import axios from 'axios';
import { env } from '../config/env';

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  // Allow up to 60s so Render free-tier cold starts complete without premature timeout.
  timeout: 60_000,
});

/** Extracts the backend's error message (`data.message`) from any thrown value. */
export function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ data?: { message?: string }; message?: string }>(err)) {
    return err.response?.data?.data?.message ?? err.response?.data?.message ?? fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
