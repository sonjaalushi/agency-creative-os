# Architecture pack — Module 00 · Client Foundation (profile M, compressed)

| File | What |
|---|---|
| [DECISIONS.md](DECISIONS.md) | Profile, active layers |
| [00-BRIEF.md](00-BRIEF.md) | Problem, users, constraints, success metric, assumptions |
| [01-MARKET.md](01-MARKET.md) | Skipped (internal tool) |
| [02-PRODUCT.md](02-PRODUCT.md) | Scope (MoSCoW), journeys J1–J6 |
| [adr/](adr/) | 0001–0006 stack decisions |
| [10-layers/](10-layers/) | UI, API/backend, data, platform |
| [20-SEAMS.md](20-SEAMS.md) | Contracts between layers |
| [21-DIAGRAMS.md](21-DIAGRAMS.md) | C4 context/containers + sequences |
| [30-GRID.md](30-GRID.md) | Layers × concerns |
| [40-FITNESS.md](40-FITNESS.md) | Automated checks |
| [50-DELIVERY-OPS.md](50-DELIVERY-OPS.md) | Environments, deploy, ops, runbook |
| [60-COST.md](60-COST.md) | Cost at launch / 1k / 10k |
| [70-COUNCIL.md](70-COUNCIL.md) | Review round, findings applied |
| [80-TRACEABILITY.md](80-TRACEABILITY.md) | Journey → screen → RPC → table → test |
| [90-CONFORMANCE.md](90-CONFORMANCE.md) | Conformance log |

## Top 5 risks and the cheapest test for each

| # | Risk | Cheapest test | Status |
|---|---|---|---|
| 1 | Questionnaire link exposes other clients' data | SQL acceptance 2a/2b: anon RPC returns only 5 keys for its client | ✅ passing |
| 2 | Staff (or a bug) changes a published foundation | SQL acceptance 6b/6c + trigger; RLS has no write path | ✅ passing |
| 3 | Server and UI disagree on required questions | `schema.test.ts` compares schema.ts with the migration | ✅ passing |
| 4 | Free-tier Supabase pauses / no backups lose real client data | README: move to Pro before real data; weekly `pg_dump` | ⚠ open (owner action) |
| 5 | Credentials typed into free-text fields | `looksLikeSecret` guard on account registry + server drops unknown keys | ✅ partial (heuristic) |
