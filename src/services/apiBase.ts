/**
 * Resolves the backend API base URL.
 *
 * - Local/dev (server.ts proxy or Vite): leave VITE_API_BASE_URL unset so
 *   requests stay same-origin relative (`/api/...`).
 * - Split deployment (static frontend on Vercel/Netlify + FastAPI on
 *   Render/etc.): set VITE_API_BASE_URL to the backend origin, e.g.
 *   `https://briefready-api.onrender.com`. The FastAPI backend must list the
 *   frontend origin in its CORS_ORIGINS env var.
 */
const raw = (import.meta.env.VITE_API_BASE_URL ?? '').trim();

export const API_BASE_URL = raw.replace(/\/+$/, '');

export function apiUrl(path: `/${string}`): string {
  return `${API_BASE_URL}${path}`;
}
