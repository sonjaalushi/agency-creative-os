# CLAUDE.md / AGENTS.md — Agency Creative OS (identical files: Claude Code reads CLAUDE.md, Codex reads AGENTS.md)

## Architecture (one screen)
Vite + React + TS SPA on Cloudflare Pages → Supabase (EU). Business rules live in Postgres: RLS for reads, **security-definer RPCs** for every state change, triggers for invariants. One Edge Function (`client-upload`) holds the only server secret use (service role → signed upload URLs).

## Folder map
| Path | What |
|---|---|
| `src/questionnaire/schema.ts` | **The** questionnaire definition (sections, fields, required, Zod) |
| `src/questionnaire/QuestionnaireForm.tsx` | Shared form (agency + client) |
| `src/pages/` | One file per screen; `ClientForm.tsx` is the public `/q/:token` page |
| `src/lib/` | supabase client, query hooks (`api.ts`), auth, types, `secrets.ts` guard |
| `supabase/migrations/` | Schema, RLS, RPCs, storage policies |
| `supabase/functions/client-upload/` | Edge Function |
| `supabase/tests/acceptance.sql` | SQL acceptance suite (rolls back) |
| `supabase/seed/demo.sql` | Demo seed (placeholders for passwords) |
| `contracts/foundation.v1.schema.json` | Read contract for future modules |
| `tests/e2e/` | Playwright smoke journeys |
| `scripts/verify.sh` | Fitness functions — run before you stop |
| `docs/architecture/` | Architecture pack, ADRs |

## Rules
- **All schema changes via migrations** in `supabase/migrations/`. Never edit in the dashboard.
- **Questionnaire changes only in `src/questionnaire/schema.ts`**, then bump `SCHEMA_VERSION` and add a migration inserting the new `questionnaire_schema_versions` row. `schema.test.ts` fails if they drift.
- **Never store credentials** (passwords, tokens, API keys) — no such columns, fields or form inputs. Account registry = IDs and display names only.
- **Published versions are immutable.** Never UPDATE/DELETE `foundation_versions`; never edit approved entries — create a draft with `supersedes_id`.
- New Postgres functions are **not executable** until you `grant execute … to authenticated` (default privileges are revoked). Grant to `anon` only for token-scoped RPCs.
- Every new table: `agency_id` + RLS + `agency_from_client` trigger. `verify.sh` checks.
- Never put the service-role key in the frontend.
- Run `bash scripts/verify.sh` before committing; run `supabase/tests/acceptance.sql` after a migration.

## How we work with agents (see `docs/AGENT-WORKFLOW.md`)
- Models: plan on Opus (`planner`), build on Sonnet (`implementer`), run checks on Haiku (`tester`), review the diff on Sonnet (`reviewer`). Agents live in `.claude/agents/`.
- `/product-architect` here: profile **M** by default; L and the full council only for client-facing/regulated work or when asked.
- `/autopilot` here: one fresh `implementer` per task with only its task + one layer doc; milestone review covers only the diff since the last milestone.

## Adding a module that reads the foundation
```ts
const { data, error } = await supabase.rpc('get_published_foundation', { p_client: clientId }); // latest
const v1 = await supabase.rpc('get_published_foundation', { p_client: clientId, p_version_no: 1 });
// data.groups.audience[].id are stable IDs — store them, never copy labels as keys.
```
Validate against `contracts/foundation.v1.schema.json`. Store the `version_id` you built on; when a new version is published, `naming_setups.status` resets to `required` — downstream modules should do the same for their own derived artefacts.
