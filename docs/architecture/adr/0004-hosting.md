# ADR 0004 · Hosting: Cloudflare Pages, deployed from GitHub Actions
Status: accepted

| Option | Verdict |
|---|---|
| **Cloudflare Pages** (free tier allows commercial use, preview per branch) | ✅ |
| Vercel Hobby | ✗ Rejected: non-commercial use only |

Deploy path: `.github/workflows/deploy.yml` (wrangler-action). Direct upload from the build session was blocked by its proxy (see 50-DELIVERY-OPS); dashboard upload of `dist/` is the manual fallback.
