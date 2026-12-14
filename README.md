# Agency Creative OS · Module 00 Client Foundation

Internal platform for a performance creative agency: private client workspaces, a secure client questionnaire link + manual intake, asset/source/account registries, and a reviewed, versioned brand foundation that future modules read.

## What's live

| | |
|---|---|
| App | https://agency-creative-os.pages.dev (Cloudflare Pages) |
| Database | Supabase project `agency-creative-os` (ref `wqcgqjlfhonixgcfwvtq`), **eu-central-1 (Frankfurt)** |
| Edge Function | `client-upload` (signed private uploads for the client form) |
| Demo login | `admin@demo.agency` (agency_admin) · `staff@demo.agency` (agency_staff) — passwords handed over privately, **not** in git. Change them (Supabase → Auth → Users) before sharing the URL widely. |
| Demo data | "RYZE — demo" (submitted questionnaire, published v1 per PDF p.9) and "Empty client — demo". Both are fictional and flagged in the UI. |

Phase 1 scope only: no AI/LLM calls, no live Meta/Triple Whale/TikTok connections, modules 01–06 shown as read-only design pages (`src/roadmap/modules.ts`) — nothing built, nothing saved. Intro for the agency owner: `docs/INTRO-CHANTAL.md`.

## Run locally

```bash
npm ci
cp .env.example .env.local   # fill VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (publishable key)
npm run dev
```

| Command | What |
|---|---|
| `npm run verify` | typecheck, unit + fitness tests, build, security greps (same as CI) |
| `npm test` | Vitest |
| `BASE_URL=… E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… E2E_STAFF_EMAIL=… E2E_STAFF_PASSWORD=… VITE_SUPABASE_URL=… VITE_SUPABASE_ANON_KEY=… npx playwright test` | 3 smoke journeys (creates and archives one `[e2e]` client) |
| `supabase/tests/acceptance.sql` | SQL acceptance suite (run in SQL editor; success = error `ALL_ACCEPTANCE_TESTS_PASSED`, everything rolls back) |

## Environment variables

| Name | Where | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | `.env.local`, GitHub repo **variables** | No (publishable) |
| `CLOUDFLARE_API_TOKEN` | GitHub repo **secret** (Pages: Edit) | Yes |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub repo variable | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Edge Function env only (automatic) | **Yes — never in the frontend** |

## Deploy

- **Code:** push to `main` → `.github/workflows/deploy.yml` runs `verify.sh` and deploys to Cloudflare Pages; other branches get preview URLs.
- **Manual fallback:** `npm run build`, then Cloudflare dashboard → Workers & Pages → `agency-creative-os` → Create deployment → upload `dist/`.
- **Database:** `supabase link --project-ref wqcgqjlfhonixgcfwvtq && supabase db push`. All schema changes go through `supabase/migrations/`.
- **Edge Function:** `supabase functions deploy client-upload --no-verify-jwt` (it authenticates with the questionnaire token itself).
- **Seed (new empty project only):** replace the password placeholders in `supabase/seed/demo.sql` locally and run it once.

## Free-tier limits (read before real client data)

- Supabase Free **pauses after 7 days without activity** and has **no automatic backups**. Move to **Supabase Pro ($25/mo)** before storing real client data, then test a restore.
- Supabase Free: 500 MB DB, 1 GB storage, 50k MAU. Cloudflare Pages Free allows commercial use.
- Ownership: the Supabase project currently sits in the organisation connected during the build. Transfer it to the client's org (Project settings → Transfer project); transfer the GitHub repo the same way.

## Security model (short)

RLS on every table, scoped by `agency_id` membership. Status changes only via security-definer RPCs that check role. `anon` can execute only `get_questionnaire_by_token` and `save_questionnaire_by_token`. Questionnaire links store only the SHA-256 of a 32-byte token, expire after 30 days and are revocable. Published foundation versions cannot be updated or deleted (trigger). Approved entries cannot be edited in place ("Propose edit" creates a superseding draft). No field stores passwords, tokens or API keys; the server drops unknown questionnaire keys.

## Assumptions made today

See `docs/architecture/00-BRIEF.md` (A1–A10). The main ones: sign-up is open but grants no access without an invitation (disable public sign-ups once staff are in); agency can edit answers after a client submits; staff may create clients and approve entries, only admin publishes and archives; previews share the production DB until a staging project exists.

## Docs

`docs/architecture/` (architecture pack), `SPEC.md`, `PLAN.md`, `CLAUDE.md`, `contracts/foundation.v1.schema.json`.
