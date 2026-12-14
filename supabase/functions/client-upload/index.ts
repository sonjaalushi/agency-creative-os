// client-upload: lets a client attach a file through their questionnaire link.
// Validates the link token (hash, not expired/revoked), then returns a signed upload URL into the
// PRIVATE bucket client-files/{client_id}/questionnaire/…  The service-role key never leaves the server.
import { createClient } from 'npm:@supabase/supabase-js@2';

const MAX = 50 * 1024 * 1024;
const BLOCKED_EXT = /\.(exe|bat|cmd|sh|js|msi|dll|scr|com|ps1|jar|app|html?|svg)$/i;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function sha256Hex(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  let body: { token?: string; file_name?: string; size?: number; mime?: string };
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const { token, file_name, size, mime } = body;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return json({ error: 'link_invalid' }, 403);
  if (!file_name || typeof size !== 'number' || size <= 0 || size > MAX) return json({ error: 'file_too_large_or_invalid' }, 400);
  if (BLOCKED_EXT.test(file_name)) return json({ error: 'file_type_not_allowed' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { data: link } = await admin.from('questionnaire_links')
    .select('id, client_id, expires_at, revoked_at')
    .eq('token_hash', await sha256Hex(token)).maybeSingle();
  if (!link || link.revoked_at || new Date(link.expires_at) <= new Date()) return json({ error: 'link_invalid' }, 403);
  const { data: resp } = await admin.from('questionnaire_responses').select('status').eq('client_id', link.client_id).single();
  if (resp?.status === 'submitted') return json({ error: 'already_submitted' }, 409);

  const safe = file_name.replace(/[^\w.-]+/g, '_').slice(-100);
  const path = `${link.client_id}/questionnaire/${crypto.randomUUID()}-${safe}`;
  const { data, error } = await admin.storage.from('client-files').createSignedUploadUrl(path);
  if (error) {
    console.error('signed upload failed', error.message);
    return json({ error: 'upload_unavailable' }, 500);
  }
  console.log(JSON.stringify({ event: 'client_upload_url', client_id: link.client_id, size, mime }));
  return json({ path, upload_token: data.token });
});
