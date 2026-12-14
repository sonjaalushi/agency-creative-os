/**
 * Heuristic guard: the platform must never store passwords, tokens or API keys.
 * Account IDs (digits, act_123…), names and normal URLs pass; long high-entropy strings and
 * well-known key prefixes are rejected before they reach the database.
 */
const KEY_PREFIXES = /^(sk[-_]|pk[-_]live|rk[-_]|ghp_|gho_|github_pat_|xox[abp]-|EAA[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{12,}|AIza[0-9A-Za-z_-]{20,}|eyJ[A-Za-z0-9_-]{10,}\.)/;

export function looksLikeSecret(value: string | null | undefined): boolean {
  if (!value) return false;
  const v = value.trim();
  if (/password\s*[:=]/i.test(v) || /token\s*[:=]/i.test(v) || /api[_ -]?key\s*[:=]/i.test(v)) return true;
  for (const word of v.split(/\s+/)) {
    if (/^https?:\/\//i.test(word)) {
      if (/[?&](access_token|token|key|api_key|password)=/i.test(word)) return true;
      continue;
    }
    if (KEY_PREFIXES.test(word)) return true;
    if (word.length >= 32 && /[a-z]/.test(word) && /[A-Z]/.test(word) && /\d/.test(word)) return true;
  }
  return false;
}
