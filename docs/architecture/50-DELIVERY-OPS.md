# 50 · Delivery and operations

| Topic | Decision |
|---|---|
| Repo | single repo; `main` = production; feature branches → preview deploys |
| Environments | prod (`agency-creative-os.pages.dev` + Supabase `agency-creative-os`); previews share the prod DB in Phase 1 (only demo data) → add a Supabase branch/staging project before real data |
| Migrations | `supabase/migrations/*.sql`, applied with `supabase db push` (or MCP). Never edit schema in the dashboard |
| Release | push to `main` → CI verify → wrangler deploy. Rollback: Cloudflare dashboard → Deployments → "Rollback" |
| DB rollback | forward-only migrations; write a compensating migration |
| Observability | Supabase logs (API, Postgres, Edge Function), `audit_events`, Cloudflare Pages analytics. Add Sentry when real users start |
| SLO (Phase 1) | J2 submit success ≥ 99 % (failures visible as Postgres errors in logs) |
| Backups | **Free tier: no automatic backups, project pauses after 7 days idle.** Before real client data: upgrade to Pro (daily backups) or run weekly `supabase db dump`. Restore test once after upgrade |
| Incident runbook | 1) Check Supabase status + project not paused (restore in dashboard). 2) Check last deploy; rollback in Cloudflare. 3) Leaked link → `revoke_questionnaire_link` or create a new link. 4) Suspected data exposure → rotate publishable key, review `audit_events` |

## Why the first production deploy is manual / CI
Cloudflare's asset upload uses a short-lived JWT in the `Authorization` header. The build session's egress proxy replaces that header with the stored API token, so `wrangler pages deploy` cannot run from the session. Deploys therefore run from GitHub Actions (`deploy.yml`), or by dragging `dist/` into the Pages dashboard.
