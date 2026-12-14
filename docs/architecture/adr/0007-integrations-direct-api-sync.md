# ADR 0007 · Ad and performance data: direct connection, nightly sync into our own database
Status: proposed. It goes into effect when Module 02 is scoped, and needs Chantal's answers to Q1–Q5 in `docs/ANSWERS-CHANTAL.md`.

## Context
Modules 02–04 need ad performance data from Meta and Triple Whale, and later TikTok and Atria. Chantal's priority is minimal manual work and something that scales without a complicated first version. Module 00 already stores each client's account IDs (`account_associations`, status `unconnected`).

## Options
| Option | Manual work | Freshness | Monthly cost | Lock-in | Verdict |
|---|---|---|---|---|---|
| A. Team exports CSVs or spreadsheets and uploads them | High: weekly, per client | As fresh as the last upload | €0 | None | ✗ As the main route; ✅ as the fallback and for history |
| **B. Our own connectors call each platform's official API every night and store the results in our database** | None after setup | Daily | €0 in API fees; runs inside the existing Supabase plan | Low: the code and data are ours | ✅ **Chosen** |
| C. A paid connector service (Supermetrics, Windsor, Fivetran) feeding our database or a sheet | Low | Daily | Usually charged per source/account, adds up with client count | Medium: data passes through a third party | ✗ For now; revisit if sources go beyond ~5 |

## Decision
**First test: Option A (CSV upload)**, decided with Sonja on 2026-12-14. It needs no approvals and proves the data is useful. Then **Option B** for regular use, with Option A kept as the fallback. Every source gets a **connector** that follows one contract (see `10-layers/integrations.md`). Each connector:
- reads only, with read-only permissions;
- runs on a schedule;
- writes into the same standard tables.

CSV upload writes into those same tables. Modules 02–04 read only the standard tables and never call a platform directly.

## Consequences
- **Meta:** the app needs Business Verification plus Advanced Access for `ads_read`, because we read other businesses' ad accounts. This takes calendar time, so start early. Source: [Meta Marketing API access](https://developers.facebook.com/docs/marketing-api/access/).
- **Triple Whale:** one API key per store, with read scopes (Summary Page and Pixel Attribution). Their docs say paid plans include API access, but whether a given plan does must be confirmed per client. Sources: [Triple Whale API keys](https://triplewhale.readme.io/reference/creating-and-managing-triple-whale-api-keys), [Triple Whale plans](https://kb.triplewhale.com/en/articles/16046642-understanding-triple-whale-plans-foundation-automate-and-enterprise).
- **Atria:** has an API key per workspace, covering ad library, brands and boards. It suits Module 03 (competitor ads). Source: [Atria API](https://intercom.help/atria-e5456f8f6b7b/en/articles/15196913-using-the-atria-api).
- **TikTok:** needs a TikTok for Business developer app, and each client's Business Center has to grant access. Vendor guides put app approval at a few days; this is unverified. Source: [TikTok developers FAQ](https://developers.tiktok.com/doc/getting-started-faq).
- Connectors need secrets. See ADR 0008.
