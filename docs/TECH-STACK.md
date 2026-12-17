# Agency Creative OS: Tech Stack One-Pager

*Proposal, December 2026. Prices are list prices at the time of writing, so check each provider's page before buying.*

**In one line:** use a few proven, low-cost services that every AI coding tool knows well. Keep the data in one place, secure it inside the database, and route every AI call through one switch, so models can be swapped without rebuilding anything.

---

## 1. The stack

| Layer | Choice | Why this one | Cost now → at go-live |
|---|---|---|---|
| App (screens) | React + TypeScript, built with Vite | The most common web stack, so Claude Code and Codex write it best | free |
| Hosting | Cloudflare Pages | Global, fast, free, no servers to look after | free → free |
| Code + automation | GitHub (private repo) + GitHub Actions | Every change is reviewed and tested, then deployed automatically. Full history, easy to hand over | free → free |
| Database | Supabase Postgres, EU (Frankfurt) | See section 2 | free → **$25/mo** (Pro) |
| Logins | Supabase Auth: email + password, optional 2-step login | Built in. Only agency staff get accounts. Clients use private links | included |
| Documents and images | Supabase Storage (private, signed links) | Already in place. Files are never public | included (100 GB on Pro) |
| Videos | Cloudflare R2 (added when video starts) | No download fees, which matters for heavy video files | ~$0–5/mo |
| Server logic | Supabase Edge Functions | Short server functions for uploads, data sync and AI calls. Keys stay on the server | included |
| Login emails | Resend (custom email sender) | Supabase's built-in sender is rate-limited and not meant for real use | free up to ~3k emails/mo |
| Error alerts | Sentry (free plan) + Supabase logs | We see an error before the client reports it | free |

**Fixed running cost at go-live: about $30–40 a month** (Supabase Pro plus a domain; everything else on free tiers). This is covered by the €200/month managed plan. AI usage comes on top and is billed at cost (section 4).

## 2. Database: is Supabase Postgres safe and big enough?

**Safe:** yes.
- Supabase holds SOC 2 Type 2 certification, encrypts data at rest and in transit, offers a GDPR data processing agreement, and stores our data in the EU.
- Security is enforced *inside the database*: every row belongs to an agency, and the database itself refuses reads from anyone outside it. A bug in the screens cannot leak another agency's data.
- No passwords, tokens or API keys are ever stored in normal tables.

**Big enough:** yes, by a wide margin.
- Rough estimate: 30 clients × 300 active ads × 365 days of daily stats ≈ **3–4 million rows a year, about 1–2 GB.** Postgres handles hundreds of millions of rows.
- Data that is written and read often is exactly what Postgres is built for. We add indexes, monthly partitions and pre-computed summary tables for dashboards as the data grows.
- When we'd need more: past roughly 50–100 million rows, or heavy dashboards across all clients. Then we copy the stats into a reporting store (BigQuery or ClickHouse) and the app stays the same. That is a later step, not a starting cost.

**Why not MySQL?** MySQL would also cope with the volume. Postgres wins because it comes bundled with logins, file storage, server functions, row-level security and JSON support in one EU service, and because AI tools know it best.

**Why EU when the clients are mostly US?** The agency operates from Europe, so EU storage keeps GDPR simple. Ad performance numbers are mostly not personal data, and the speed difference is negligible. If a US client ever requires US storage, we can add a separate US project.

## 3. How data comes in

1. **Step 1, CSV upload** (Meta, Triple Whale, TikTok exports). Cheap, works now, and no API keys are needed.
2. **Step 2, nightly read-only sync** through each platform's official API into the same standard tables. API keys live in Supabase's encrypted vault and are never shown in the app.
3. **Dashboards** read pre-computed summary tables, so they stay fast as the data grows.

## 4. AI: models, switching and costs

**One AI switch.** Every AI call (text, image or video) goes through a single server function.
- A settings table says which model handles which task, for example "ad copy → Claude Sonnet" or "video → Kling".
- Changing a model is one setting, not a code change. Models change or shut down often: OpenAI closed the Sora 2 video API in September 2026, which is why we don't hard-wire any provider.
- Every call is logged with the client, task, model and cost, and each client gets a monthly spending cap.

| Task | Start with | Price (approx.) |
|---|---|---|
| Strategy, briefs, analysis | Claude Opus 5.5 | $4 / $20 per million tokens (in / out) |
| Everyday copy, hooks, naming | Claude Sonnet 5.5 | $2 / $10 per million tokens |
| Bulk tagging and sorting | Claude Haiku 5.5 | $0.10 / $0.50 per million tokens |
| Static ad images | Nano Banana (Google) or GPT Image (OpenAI): both handle on-image text well | ~$0.03–0.13 per image |
| Video clips | One API key via **fal.ai** to test Veo 3.1, Kling 3/4 and Seedance 2.0 side by side | ~$0.03–0.40 per second of video |

**Why the Kling videos looked weak.** It's usually the method, not only the model:
- Text-to-video from a short prompt gives generic results.
- What works better:
  1. Make a still keyframe first: product image + brand style.
  2. Animate it (image-to-video).
  3. Use a structured shot prompt: subject, action, camera move, light, 5–8 seconds.
  4. Generate 3–4 variants and pick the best.
- The client foundation (Module 00) feeds these prompts automatically, so every video starts from the brand's real audience, tone and claims.
- **Next step:** run a bake-off. The same 5 briefs go through 3 video models, and Chantal scores the results blind. Then we pick by evidence.

**Cost example:** a 30-second ad built from 4 clips of 8 seconds, with 4 variants each, is ~128 seconds of generation. That costs **~$13–50 per finished ad**, depending on the model.

**Note:** a Claude.ai subscription and the Claude API are separate. The app needs an API account (pay per use), owned by the agency.

## 5. Guardrails

- **Keys:** only in GitHub, Supabase and Cloudflare secrets. Never in the code, the browser or the database tables.
- **People:** a human approves every AI output before it is exported or used in an ad. Nothing is published automatically.
- **Spend:** monthly AI caps per client, plus billing alerts on every provider.
- **Data:** daily backups (Supabase Pro), private files only, and an EU region with a data processing agreement.
- **Change control:** every change goes through a GitHub pull request, then automatic checks (security rules, tests), then auto-deploy. Database changes go through versioned scripts only, never manual edits.
- **AI content:** label AI-generated video and image ads where the platform or law requires it (Meta and TikTok rules, EU AI Act transparency rules). Use only creator likenesses and voices we have written rights to.
- **Lock-in:** Postgres, React and standard APIs can all be moved to another provider if ever needed. The agency owns every account.

## 6. Decisions for Chantal

1. Keep data in the EU (recommended), or does a US client require US storage?
2. Upgrade Supabase to Pro ($25/mo) when real client data goes in.
3. Open a Claude API account (and fal.ai for media) in the agency's name, with spending caps.
4. Run the video bake-off: pick 5 briefs and score 3 models.
5. Share which tools your contacts use. We'll check them against this page.

---

> **For Chantal's Claude.** Paste this page and ask: *"Act as a senior technical advisor for a small creative agency. Challenge this stack on cost, security, scalability and lock-in. Name anything missing or risky, and suggest cheaper alternatives only where they are as safe. Keep answers short and non-technical."*
