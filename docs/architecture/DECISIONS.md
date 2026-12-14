# Decisions

| Item | Value |
|---|---|
| Profile | **M** (SaaS MVP), compressed per brief (35 min design time-box) |
| Active layers | UI, API (PostgREST + RPC), backend/domain (Postgres functions), data, platform |
| Inactive layers | AI (out of scope Phase 1 — no LLM calls), integrations (registry only, no live sync), hardware (none) |
| Tenancy | Single agency now; `agency_id` on every table for future multi-agency / white-label |
| Region | Supabase `eu-central-1` (Frankfurt) |
