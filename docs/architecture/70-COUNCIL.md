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
