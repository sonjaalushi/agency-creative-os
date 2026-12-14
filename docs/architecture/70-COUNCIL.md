# 70 · Council (one round, 10 findings)

| # | Role | Finding | Decision |
|---|---|---|---|
| 1 | Security | Token in URL can leak via `Referer` to linked sites | **Applied**: `Referrer-Policy: no-referrer` in `_headers` |
| 2 | Security | Anon token RPCs could be brute-forced | **Accepted**: 256-bit tokens + generic `link_invalid`; rate limiting not available on free tier → revisit with Pro/WAF |
| 3 | Security | Client uploads could carry HTML/SVG/executables | **Applied**: extension blocklist in Edge Function; bucket private; downloads via 60 s signed URLs |
| 4 | Data | UI and server required lists can drift | **Applied**: fitness test `schema.test.ts` |
| 5 | Data | Callers could forge `agency_id` on child rows | **Applied**: trigger sets `agency_id` from the client |
| 6 | Security | Open sign-up | **Applied**: no membership without invitation → "No workspace access"; README: disable sign-ups after onboarding |
| 7 | QA | Status changes through plain UPDATE would bypass rules | **Applied**: guard trigger + RLS update only on drafts; approve/reject via RPC |
| 8 | SRE | Free tier pauses + no backups | **Applied (docs)**: README + 50-DELIVERY-OPS; owner must upgrade before real data |
| 9 | Platform | Session proxy blocks Cloudflare asset upload | **Applied**: deploy via GitHub Actions; dashboard upload fallback |
| 10 | Product | Orphan files if a client removes an upload before submit | **Accepted risk**: small; cleanup job later (list objects not referenced by `sources`) |

## Round 2 · Integrations addendum (ADR 0007–0009)
| # | Role | Finding | Resolution |
|---|---|---|---|
| 1 | Security | Connection keys contradict the Phase 1 "no keys" rule | ADR 0008: vault only, never in tables or the browser. Needs Chantal's OK (Q6) |
| 2 | Integrations | Meta revises numbers within its attribution windows | Re-fetch the last 28 days every night, and make writes safe to repeat |
| 3 | Data | Performance data is useless unless ads map to foundation entries | Module 01 naming codes come first. Ads that don't decode are shown as "unmapped", never guessed |
| 4 | FinOps | Paid connector services charge per source or account and grow with client count | Build our own connectors for 2–3 sources. Revisit above ~5 sources (ADR 0007, option C) |
| 5 | Delivery | Meta approval is the critical path for Module 02 | Start Business Verification and App Review during Module 01, behind Chantal's decision |
| 6 | Privacy | Triple Whale can expose customer-level data | Pull store-level and ad-level aggregates only |
| 7 | Product | Scope creep from "connect everything" | The tool inventory (Q1) decides. Pull only metrics used in weekly decisions (Q4) |
| 8 | SRE | One broken account must not block the rest | Each account syncs on its own, with a `sync_runs` log, alerts and a "sync now" button |
