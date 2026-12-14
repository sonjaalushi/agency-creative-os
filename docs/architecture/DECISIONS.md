# Decisions

| Item | Value |
|---|---|
| Profile | **M** (SaaS MVP), compressed per brief (35 min design time-box) |
| Active layers | UI, API (PostgREST + RPC), backend/domain (Postgres functions), data, platform |
| Inactive layers | AI (out of scope Phase 1 — no LLM calls), integrations (registry only, no live sync), hardware (none) |
| Tenancy | Single agency now; `agency_id` on every table for future multi-agency / white-label |
| Region | Supabase `eu-central-1` (Frankfurt) |

## Addendum · integrations (proposed, for Module 02)
| Item | Value |
|---|---|
| Data route | Direct, read-only API connectors with a nightly sync into our own tables. CSV upload as fallback (ADR 0007) |
| Keys | Encrypted vault, readable only by the sync functions (ADR 0008). Pending Chantal's OK |
| Build and ownership | Custom app built with Claude Code. All accounts transferred to the agency (ADR 0009) |
| Order | 00 Foundation → 01 Naming (makes ads decodable) → 02 Performance data |
| Open questions for Chantal | Q1–Q6 in `docs/ANSWERS-CHANTAL.md` |
