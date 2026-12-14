# 60 · Cost

| Layer | Launch (1 agency, ~5 staff, ~20 clients) | 1k users | 10k users |
|---|---|---|---|
| Cloudflare Pages | $0 (free: unlimited static requests, 500 builds/mo) | $0 | $0–20 (Pro if needed) |
| Supabase | $0 free (500 MB DB, 1 GB storage, 50k MAU) — **move to Pro $25/mo before real client data** (backups, no pausing) | $25 + storage overage | $25 + compute add-on (~$50–100) |
| GitHub | $0 (private repo, Actions minutes free tier 2,000/mo) | $0 | $0 |
| **Total** | **$0 → $25/mo recommended** | ~$25–35/mo | ~$100–150/mo |

Arithmetic: storage is the driver — 20 clients × ~10 files × 20 MB ≈ 4 GB → Pro includes 100 GB. Spend alerts: Supabase usage email at 80 %; Cloudflare none needed.
