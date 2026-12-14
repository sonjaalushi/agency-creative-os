import { defineConfig } from '@playwright/test';

// Smoke journeys run against BASE_URL (local preview or the deployed site).
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:4173', trace: 'off', acceptDownloads: true },
});
