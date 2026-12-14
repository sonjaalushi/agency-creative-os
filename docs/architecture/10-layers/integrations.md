# Layer · Integrations (design for Module 02 onward. Not built in Phase 1)

## Responsibility
Bring outside data into our own database on a schedule. It reads only and never writes back to Meta, Triple Whale, TikTok or Atria. Modules 02–04 read only our standard tables.

## Flow
```mermaid
flowchart LR
  subgraph Sources
    M[Meta Marketing API]:::s
    T[Triple Whale API]:::s
    K[TikTok Business API]:::s
    A[Atria API]:::s
    C[CSV upload - fallback]:::s
  end
  S[Nightly scheduler<br/>pg_cron] --> F[sync-* functions<br/>one per source]
  V[(Encrypted vault<br/>keys)] -. read only by .-> F
  M & T & K & A --> F
  C --> I[import function]
  F & I --> R[(raw_imports<br/>kept 30 days)]
  F & I --> D[(ad_daily_metrics<br/>store_daily_metrics<br/>competitor_ads)]
  D --> N[Name decoder<br/>Module 01 codes → foundation entry IDs]
  N --> U[Modules 02–04 dashboards]
```

## Connector contract (every source, including CSV)
| Item | Rule |
|---|---|
| Input | client_id, account ID from the `account_associations` registry, date range |
| Output | rows in a standard table, always with `source`, `account_ref`, `date`, `fetched_at` |
| Re-runs | Safe to repeat: the same day is overwritten, never duplicated |
| Look-back | Each night re-fetches the last 28 days, because platforms revise numbers within their attribution windows |
| Failure | The account shows `error`, the reason and the last good sync date. Other accounts keep syncing. Admins get an alert email |
| Limits | Respects each platform's rate limits and backs off on errors |

## Standard tables (sketch; each has `agency_id`, `client_id` and RLS, like every table)
| Table | Grain | Fed by |
|---|---|---|
| `ad_daily_metrics` | ad × day | Meta, TikTok, CSV |
| `store_daily_metrics` | store × day (revenue, orders, blended ROAS, attribution) | Triple Whale, CSV |
| `competitor_ads` | ad (first seen, still running, creative link) | Atria, Meta Ad Library |
| `sync_runs` | run (source, account, rows, status, error) | All connectors |

Which metric columns these tables get depends on Chantal's answers (Q4).

## Linking performance to the foundation
An ad's name is built by Module 01 from foundation entry codes. The decoder turns the name back into entry IDs. Ads with names that don't decode are shown as "unmapped" and never guessed. That's why Module 01 comes before Module 02.

## Grid row
| Concern | Control |
|---|---|
| Security | Read-only scopes (`ads_read` only, never `ads_management`). Keys live in the vault (ADR 0008) |
| Privacy | Ad-level aggregates only. No personal customer data pulled from Triple Whale |
| Reliability | Per-account isolation, 28-day re-fetch, `sync_runs` log, alerts |
| Performance | Nightly, off-peak; dashboards read our tables, never the live APIs |
| Cost | Platform APIs don't charge for reads; data volume is small (about 100 ads × 365 days ≈ 36k rows per client a year) |
| Quality | A contract test per connector against recorded sample responses |
| Operability | The admin page shows each account's status, last sync and a "sync now" button |
