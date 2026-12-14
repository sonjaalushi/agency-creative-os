import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const configError = !url || !key ? 'Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY' : null;

// Public (anon/publishable) key only. The service-role key never ships to the browser.
export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing', {
  auth: { persistSession: true, autoRefreshToken: true },
});

/** Turns a PostgREST / RPC error into a message a person can act on. */
export function friendlyError(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (msg.startsWith('missing_required:')) return `Please complete the required fields: ${msg.split(':')[1].trim()}.`;
  if (msg.startsWith('publish_blocked:')) return `Cannot publish yet — ${msg.split(':').slice(1).join(':').trim()}.`;
  if (msg.startsWith('forbidden')) return 'You do not have permission for this action (agency admin only).';
  if (msg === 'link_invalid') return 'This questionnaire link has expired or was revoked.';
  if (msg === 'already_submitted') return 'This questionnaire was already submitted.';
  if (msg.includes('cannot be edited in place')) return 'Approved entries cannot be edited. Use “Propose edit”.';
  if (msg.toLowerCase().includes('failed to fetch')) return 'Network error — check your connection and try again.';
  return msg;
}

export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
