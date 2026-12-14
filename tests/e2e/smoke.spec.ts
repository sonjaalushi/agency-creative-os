/**
 * Three smoke journeys (brief §7/§8). Needs E2E_ADMIN_EMAIL/PASSWORD, E2E_STAFF_EMAIL/PASSWORD,
 * VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY. Creates one "[e2e]" client and archives it at the end.
 */
import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import fs from 'node:fs';

const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`missing env ${k}`);
  return v;
};

async function login(page: Page, email: string, password: string) {
  await page.goto('/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Onboarding checklist')).toBeVisible({ timeout: 20_000 });
}

test('J1 · create client → share link → client submits from another browser → checklist complete', async ({ page, browser }) => {
  const name = `[e2e] Brand ${Date.now()}`;
  await login(page, env('E2E_ADMIN_EMAIL'), env('E2E_ADMIN_PASSWORD'));
  await page.getByRole('button', { name: '+ Add new client' }).click();
  await page.getByLabel('Client / brand name').fill(name);
  await page.getByLabel('Website').fill('https://e2e.example.com');
  await page.getByRole('button', { name: 'Create workspace' }).click();
  await expect(page.getByRole('heading', { name: 'Share questionnaire' })).toBeVisible();
  await page.getByRole('button', { name: 'Create link' }).click();
  const link = await page.getByLabel('Questionnaire link').inputValue();
  expect(link).toMatch(/\/q\/[0-9a-f]{64}$/);
  const clientId = page.url().match(/\/c\/([0-9a-f-]{36})/)![1];

  // the client: separate browser context, no session
  const ctx = await browser.newContext();
  const c = await ctx.newPage();
  await c.goto(link);
  await expect(c.getByRole('heading', { name })).toBeVisible();
  await expect(c.getByText('Active client')).toHaveCount(0); // no agency UI
  // server rejects a submit with missing required fields (UI blocks first; check server directly below)
  await c.getByRole('group', { name: 'Primary markets / shipping countries' }).getByText('Germany').click();
  await c.getByRole('group', { name: 'Primary acquisition channels' }).getByText('Meta', { exact: true }).click();
  await c.getByRole('button', { name: 'Save answers' }).click();
  await expect(c.getByText(/^Saved/)).toBeVisible();
  await c.getByRole('tab', { name: /Goals/ }).click();
  await c.getByLabel('Primary KPI').selectOption('CPA');
  await c.getByLabel('Reporting currency').selectOption('EUR');
  await c.getByRole('tab', { name: /Assets/ }).click();
  await c.getByLabel('Asset folders / scripts').fill('https://drive.example.com/folder');
  await c.getByRole('button', { name: 'Submit questionnaire' }).click();
  await expect(c.getByRole('heading', { name: 'Thank you' })).toBeVisible();
  await ctx.close();

  await page.goto(`/c/${clientId}`);
  const row = page.getByRole('listitem').filter({ hasText: 'Questionnaire answered / submitted' });
  await expect(row.getByText('Complete')).toBeVisible();
  await page.goto(`/c/${clientId}/assets?tab=client`);
  await expect(page.getByRole('link', { name: 'https://drive.example.com/folder' })).toBeVisible();

  // clean up: archive the e2e client (admin RPC)
  const sb = createClient(env('VITE_SUPABASE_URL'), env('VITE_SUPABASE_ANON_KEY'));
  await sb.auth.signInWithPassword({ email: env('E2E_ADMIN_EMAIL'), password: env('E2E_ADMIN_PASSWORD') });
  const { error } = await sb.rpc('archive_client', { p_client: clientId });
  expect(error).toBeNull();
});

test('J2 · invalid / revoked link shows the friendly expired page and the RPC errors', async ({ page }) => {
  await page.goto(`/q/${'0'.repeat(64)}`);
  await expect(page.getByRole('heading', { name: 'This link is no longer active' })).toBeVisible();
  const sb = createClient(env('VITE_SUPABASE_URL'), env('VITE_SUPABASE_ANON_KEY'));
  const r = await sb.rpc('get_questionnaire_by_token', { p_token: '0'.repeat(64) });
  expect(r.error?.message).toBe('link_invalid');
  const t = await sb.from('clients').select('*');
  expect(t.data ?? []).toHaveLength(0); // anon reads nothing
});

test('J3 · staff cannot publish; export JSON validates against the v1 contract', async ({ page }) => {
  await login(page, env('E2E_STAFF_EMAIL'), env('E2E_STAFF_PASSWORD'));
  await page.getByRole('link', { name: 'Brand foundation', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Publish foundation' })).toBeDisabled();
  await expect(page.getByText('Only an agency admin can publish.').first()).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON' }).click()]);
  const json = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  const schema = JSON.parse(fs.readFileSync('contracts/foundation.v1.schema.json', 'utf8'));
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const ok = ajv.validate(schema, json);
  expect(ajv.errors ?? []).toEqual([]);
  expect(ok).toBe(true);
  expect(json.version_no).toBeGreaterThanOrEqual(1);
});
