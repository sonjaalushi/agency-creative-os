# Handover: Agency Creative OS

*Updated 19 Dec 2026. Read this first in a new session (Claude Code, Codex or a person). Project rules are in `AGENTS.md` / `CLAUDE.md` (identical). This file is the state of the project. It contains no secrets.*

## 1. What it is

An internal tool for Chantal's creative agency (CH Content Management). It brings all of a client's information into one place and turns it into a **published, versioned "client foundation"**: audiences, pains, desires, angles, offers, proof. Later modules read that foundation to name, analyse and create ad creatives.

- **People:** Chantal is the owner and agency admin. Sonja is the developer. Clients have no accounts; they fill in a questionnaire through a private link.
- **Module 00 (Client Foundation) is built, live and being tested by Chantal.**
- Modules 01–06 exist as **design pages only** (read-only, nothing saved): 01 Naming convention, 02 Internal intelligence (Meta / Triple Whale / TikTok data), 03 External intelligence, 04 Creative strategy (weekly), 05 Copywriting, 06 Video reviewer & QA. Definitions are in `src/roadmap/modules.ts`.

## 2. Where things are

| What | Where |
|---|---|
| Live app | https://agency-creative-os.pages.dev |
| Code | https://github.com/sonjaalushi/agency-creative-os (branch `main`; a push auto-deploys) |
| Database, logins, files | Supabase project `wqcgqjlfhonixgcfwvtq`, EU (Frankfurt) |
| Hosting | Cloudflare Pages project `agency-creative-os` |
| Deploy settings | GitHub repo variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `CF_ACCOUNT_ID`; secret `CLOUDFLARE_API_TOKEN` |
| Local settings | `.env.local` (git-ignored); template in `.env.example` |

**Accounts with admin access:** Chantal (`chcontentmanagement@gmail.com`), Sonja, plus the demo users `admin@demo.agency` and `staff@demo.agency`. Demo passwords are not in the repo; ask Sonja.

All accounts are currently under Sonja's name. **Planned:** move GitHub, Supabase and Cloudflare to accounts owned by Chantal, with Sonja as admin. Do this before any real client data goes in (section 6).

## 3. How it's built (one screen)

- **Frontend:** Vite + React + TypeScript single-page app on Cloudflare Pages. One file per screen in `src/pages/`. `ClientForm.tsx` is the public `/q/:token` client page.
- **Backend:** Supabase Postgres. Security is enforced in the database:
  - RLS (row-level security) for reads.
  - Security-definer RPCs (database functions) for every write.
  - Triggers for invariants: published versions can't change, and `agency_id` is filled automatically.
- **Edge Function `client-upload`:** the only place that uses the service role. It issues signed upload URLs for client files (private bucket `client-files`, 50 MB max, blocked file types).
- **Questionnaire:** defined once in `src/questionnaire/schema.ts` and used by both the agency and the client form.
- **Read contract for later modules:** `contracts/foundation.v1.schema.json` plus the RPC `get_published_foundation`. Example in `AGENTS.md`.
- **Client links:** only the SHA-256 hash of the token is stored. Links can expire and be revoked.

Full architecture pack: `docs/architecture/`. ADRs 0001–0009 cover frontend, database, business rules, hosting, questionnaire, immutability, integrations, credentials, build approach and ownership.

## 4. Run, test, deploy

Install and run locally:

```bash
npm install
```

```bash
npm run dev
```

| Check | Command | Status at handover |
|---|---|---|
| Fitness checks (run before every commit) | `bash scripts/verify.sh` | passing |
| Unit tests | `npm test` | passing |
| Type check + build | `npm run build` | passing |
| End-to-end, 5 journeys | `npx playwright test --trace off` (needs `npm run preview` running) | 5/5 passing |
| SQL acceptance suite | run `supabase/tests/acceptance.sql` against the database (it rolls back) | passing |

- **Deploy:** push to `main`. GitHub Actions (`.github/workflows/deploy.yml`) builds and deploys to Cloudflare, and `ci.yml` runs the checks.
- **Database changes:** only as new files in `supabase/migrations/`, never edited in the dashboard.

## 5. How we work

- **Agents** (in `.claude/agents/`): `planner` (Opus), `implementer` (Sonnet, a fresh one per task), `tester` (Haiku), `reviewer` (Sonnet, reviews the diff only). The main session runs on `opusplan`. Details: `docs/AGENT-WORKFLOW.md`.
- **Codex** has no agent files. Use the same task text the planner writes and choose the model by hand.
- **With Chantal:**
  - Availability and communication: Mon–Fri, 2–4 pm. Communication runs through Slack; Chantal tags "emergency" for urgent issues.
  - Weekly commitment: 10–15 h a week, tracked hours at €70/h.
  - Meetings: a weekly meeting, in person or online.
  - Tasks: a shared Google Sheet, where Chantal sets priority and approves each estimate before work starts.
  - Her input: feedback arrives as Loom videos, and new screens as HTML mockups.
- **Commercial terms:** after launch, a managed plan at €200/month (hosting, database, monitoring, updates); fixes and AI usage are extra. Details in `docs/ANSWERS-CHANTAL.md`.

## 6. Open items

| Item | Status | Owner |
|---|---|---|
| Chantal's test feedback (testing guide: `docs/testing-guide/`) | waiting | Chantal |
| Shared sheet with first tasks, plus Loom walkthrough | Chantal preparing | Chantal |
| Answers to questions Q1–Q7 in `docs/ANSWERS-CHANTAL.md` | waiting | Chantal |
| Tool research from her contacts (data, dashboards, AI video) | expected next week | Chantal |
| Move accounts to Chantal's ownership (GitHub, Supabase, Cloudflare) | before real data | both |
| Supabase Auth Site URL = `https://agency-creative-os.pages.dev`, redirect `…/**` | set, not verified | Sonja |
| Custom email sender (Resend); Supabase's built-in sender is rate-limited | before go-live | Sonja |
| Supabase Pro ($25/mo) and remove or rotate demo passwords | at go-live | Chantal / Sonja |
| One-click reset of the RYZE demo client | not built | Sonja |
| UI/UX audit of Module 00 (`impeccable` + design review + accessibility) | proposed | Sonja |
| Updated product-architect / autopilot skills (zips) | built; Sonja to upload in claude.ai | Sonja |

## 7. Next development step

Recommended (Chantal confirms the priority in the sheet):

1. **Now, no input needed:** the UI/UX audit (list only), the RYZE demo reset, and go-live preparation.
2. **Next module: Module 02, step 1 – CSV import** of Meta and Triple Whale exports into standard tables, plus a first dashboard (12–18 h). Step 2 is a nightly read-only API sync, with keys in the Supabase vault (14–22 h, ADR 0007/0008). Module 01 Naming (8–14 h) is the alternative.
3. **AI features (later modules):** every model call goes through one server function. A settings table maps each task to a model, every call is logged with its cost, and each client has a monthly spending cap. See `docs/TECH-STACK.md`.

## 8. Key documents

| File | For |
|---|---|
| `AGENTS.md` / `CLAUDE.md` | Rules for any coding agent |
| `SPEC.md`, `PLAN.md` | Module 00 spec and build plan |
| `docs/architecture/` | Architecture pack and ADRs |
| `docs/TECH-STACK.md` (+ PDF) | Tech stack, running costs and guardrails (sent to Chantal) |
| `docs/ANSWERS-CHANTAL.md` | Plain-language answers, prices and estimates |
| `docs/INTRO-CHANTAL.md` | Intro and 10-minute walkthrough |
| `docs/testing-guide/` | Step-by-step testing guide with screenshots (PDF) |
| `docs/AGENT-WORKFLOW.md` | Models per agent, build loop |
