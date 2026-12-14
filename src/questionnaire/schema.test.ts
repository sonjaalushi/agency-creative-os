// Fitness function: the server's required/allowed/link lists (migration) must equal schema.ts.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_KEYS, ALL_FIELDS, LINK_FIELDS, REQUIRED_KEYS, SCHEMA_VERSION, draftSchema, missingRequired } from './schema';

function latestSchemaInsert(): string {
  const dir = path.resolve(__dirname, '../../supabase/migrations');
  const sql = fs.readdirSync(dir).sort().map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const blocks = sql.split('insert into public.questionnaire_schema_versions').slice(1);
  const block = blocks.find((b) => new RegExp(`^\\s*\\([^)]*\\)\\s*values\\s*\\(\\s*${SCHEMA_VERSION}\\s*,`).test(b));
  if (!block) throw new Error(`no migration inserts schema_version ${SCHEMA_VERSION}`);
  return block;
}
const arrays = (s: string) => [...s.matchAll(/array\[([^\]]*)\]/g)].map((m) => m[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')));

describe('questionnaire schema ⇄ server', () => {
  const block = latestSchemaInsert();
  const [required, allowed] = arrays(block);
  it('required keys match', () => expect([...required].sort()).toEqual([...REQUIRED_KEYS].sort()));
  it('allowed keys match', () => expect([...allowed].sort()).toEqual([...ALLOWED_KEYS].sort()));
  it('link fields match', () => {
    const json = JSON.parse(block.match(/'(\{[\s\S]*?\})'::jsonb/)![1]);
    expect(json).toEqual(LINK_FIELDS);
  });
  it('no field collects credentials', () => {
    const bad = /(password|passwd|secret|api[_ ]?key|access[_ ]?token|\btoken\b|credential)/i;
    expect(ALL_FIELDS.filter((f) => bad.test(f.key) || bad.test(f.label))).toEqual([]);
  });
  it('field keys are unique', () => expect(new Set(ALL_FIELDS.map((f) => f.key)).size).toBe(ALL_FIELDS.length));
});

describe('validation', () => {
  it('flags missing required', () => expect(missingRequired({ brand_name: 'x' })).toContain('website'));
  it('accepts a complete answer set', () => {
    const a = { brand_name: 'B', website: 'https://b.test', markets: ['Germany'], channels: ['Meta'], primary_kpi: 'CPA', currency: 'EUR' };
    expect(missingRequired(a)).toEqual([]);
    expect(draftSchema.safeParse(a).success).toBe(true);
  });
  it('rejects unknown keys and bad URLs', () => {
    expect(draftSchema.safeParse({ password: 'x' }).success).toBe(false);
    expect(draftSchema.safeParse({ website: 'javascript:alert(1)' }).success).toBe(false);
  });
});
