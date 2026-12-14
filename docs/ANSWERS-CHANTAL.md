# Answers to your questions: Client Foundation and what comes after

**In short:** we build your own web app, keep all the data in one secure EU database, and for the data module, test first with simple CSV uploads, then connect Meta and Triple Whale directly so the numbers update by themselves every night. Module 00 is already live for you to try.

---

## 1. How we build it
- **A custom web app, made only for your agency.** I build it with AI coding assistants and review and test every change myself.
- **Coding tools:** we switch between **Claude Code** and **Codex**, whichever fits the task better. Both follow the same project rules file, and the same automatic checks run on every change, so the result is consistent whichever tool wrote it.
- **AI inside the platform (later modules):** the model is **chosen per task**, for example one model for research and another for copywriting. The platform calls AI through one central point, so switching models doesn't mean rebuilding. Nothing is automated until you approve the prompts.

## 2. Database and logins (now)
| | What we use now | Cost |
|---|---|---|
| **Database** | Supabase, a standard Postgres database hosted in the EU (Frankfurt) | Free plan while testing |
| **Files** | Supabase private storage: no public links, max 50 MB per file | Free (1 GB) |
| **Logins** | Supabase login: email and password, with "Forgot password?". **Invite only:** nobody gets in without being added by an admin | Free (up to 50,000 users) |
| **Roles** | Admin (everything, including publishing and inviting) and Staff (everything except publishing) | — |
| **Clients** | No account. They use a private questionnaire link that expires after 30 days and can be revoked | — |
| **Security** | Access rules are enforced inside the database itself, not just hidden in the screens | — |

**Later, if needed:** Google sign-in and two-step login can be switched on in the same login system, with no rebuild. When real client data goes in, we move to the paid database plan for daily backups. It's included in the Managed plan (section 5).

## 3. Meta and Triple Whale
**This isn't part of Module 00.** Module 00 only records which accounts belong to each client. Here's how the later data module will work, in two steps:

| Step | How it works |
|---|---|
| **Step 1: first test with CSV** | Your team exports a report from Meta or Triple Whale and uploads it. The platform reads it and shows results by audience, angle, UMP and so on. No approvals or setup needed, so we can test with real numbers straight away. |
| **Step 2: direct connection** | Once the test shows the data is useful, we connect Meta and Triple Whale directly. Every night the platform pulls the latest numbers itself, with no uploads. CSV stays available as a backup. |

Both steps fill the same tables, so moving to Step 2 needs no rebuild.

- **Safety:** read-only access. The platform can look at the numbers but can never change, pause or spend on an ad.
- **Linking numbers to your strategy:** ad names are built from your approved foundation (Module 01: Naming). The platform can then group results by your foundation entries. **That's why Naming comes before the data module.**
- **TikTok and Atria** plug in the same way later.
- **The one waiting period (Step 2 only):** Meta has to verify your business and approve read access. It's paperwork and calendar time, not cost. We can request it while Step 1 runs.

## 4. Making changes later
- The platform is built in separate blocks, so a new module or a changed step doesn't break what works.
- **How a change happens:**
  1. You ask for it.
  2. I build it on a test version.
  3. You check it.
  4. It goes live. If something is wrong, we roll back in one click.
- **How long:** a new question in the questionnaire takes minutes; small changes take 1–4 hours.

## 5. Ownership and maintenance: Managed plan
I host and look after everything for you, so there's nothing for you to set up or manage, and you still own it all.

**Managed plan: €200/month**
- Hosting, EU database with daily backups, code storage
- Monitoring, security updates, backup checks
- Keeping up with platform changes (for example when Meta or Triple Whale update their systems)
- **You own the code and all data.** On request, I move everything to your own accounts at any time.

**Not included, billed separately:**
- **Small fixes, changes and new requests:** €70/h, only when you ask for them.
- **AI usage:** the AI tools for development and, later, AI inside the platform. Paid directly by you, because it depends on how much is used.
- **Your own tool subscriptions** (Triple Whale, Atria, Meta ads).

Because I'll be storing your clients' data, we'll sign a short data-protection (GDPR) agreement.

**When it starts:** testing stays on free plans at **€0**. The Managed plan starts when real client data goes in, which is when daily backups are needed.

## 6. Tools and hosting: options compared
We use free plans wherever they're good enough. Free limits are as of today; we check them again before deciding.

| Need | Option | Free plan | Good for us? |
|---|---|---|---|
| **Website hosting** | **Cloudflare Pages** (in use) | Free, unlimited visits, includes commercial use | ✅ **Keep.** Free for good |
| | Vercel | The free plan is for non-commercial use only | ✗ |
| | Netlify | Free with monthly limits | ≈ Works, no advantage |
| **Database + logins + security rules** | **Supabase** (in use, EU) | Free: 500 MB data, 1 GB files, 50,000 users. Pauses after 7 days unused, no backups | ✅ **Keep.** Database, logins, private files and access rules in one place. Paid plan (about $25/month) only once real client data goes in |
| | Cloudflare D1 | Free, about 5 GB | ✗ Has no logins or access rules built in; we'd rebuild those ourselves |
| | Neon (Postgres) | Free, about 0.5 GB | ✗ A database only, with no logins or file storage |
| | Firebase (Google) | Free plan available | ✗ Harder to keep data rules strict, and tied to Google |
| | Airtable / Notion | Free plans | ✗ No real security rules, versioning or automatic data imports |
| **Files** (brand books, scripts, research) | **Supabase Storage** (in use) | 1 GB free | ✅ Enough for now |
| **Big video files** (later, for video QA) | Cloudflare R2 | 10 GB free, no download fees | ✅ **Add later** for videos |
| **Code** | **GitHub** (in use) | Free private repository | ✅ Keep |
| **Automatic deploys** | **GitHub Actions → Cloudflare** (in use) | Free | ✅ Keep |

**Decision:** keep **Cloudflare + Supabase + GitHub**. All three are free today, and moving away from any of them would mean rebuilding work that's already done.

**Cost:** €0 while testing. Once real client data goes in, the paid database (needed for backups) is covered by the Managed plan (section 5). You don't pay these tools separately.

## 7. Cost and timeline
Rate: **€70/h**. I build with AI and review and test every step myself. Hours are shown as a minimum and maximum so the plan stays realistic. **These are rough estimates for now. The real time can be less or more.** I track the hours actually worked and bill only those. The calendar assumes 1–2 hours of work a day.

### Module 00: Client Foundation (what you asked for)
| Step | Hours (min–max) | Calendar (min–max) | Cost (min–max) |
|---|---|---|---|
| Build and live demo | ✅ done | — | **Free of charge**, so you can test how it works |
| Your feedback round and changes | 4–8 h | 1–2 weeks | €280–560 |
| Move to your accounts and set up your team | 2–4 h | 2–4 days | €140–280 |
| **Module 00 total** | **6–12 h** | **1–3 weeks** | **€420–840** |

### Next modules: rough estimates for planning only
These aren't quotes. Each module gets a proper quote once we've agreed its details, and the AI modules (03–06) once your prompts are ready.

| Module | Hours (min–max) | Calendar (min–max) | Cost (min–max) |
|---|---|---|---|
| 01 · Naming convention | 8–14 h | 1–3 weeks | €560–980 |
| 02 · Performance data, step 1: CSV | 12–18 h | 1.5–4 weeks | €840–1,260 |
| 02 · Performance data, step 2: direct Meta + Triple Whale | 14–22 h | 2–5 weeks, plus Meta's approval time | €980–1,540 |
| 03 · External intelligence (competitor ads, e.g. from Atria) | 16–28 h | 2–6 weeks | €1,120–1,960 |
| 04 · Creative strategy (weekly AI brief + your approval) | 16–30 h | 2–6 weeks | €1,120–2,100 |
| 05 · Copywriting (AI scripts from approved angles) | 14–24 h | 1.5–5 weeks | €980–1,680 |
| 06 · Video reviewer & QA | 24–40 h | 2.5–8 weeks | €1,680–2,800 |

Video QA has the widest range: it depends on how much of the review can be automated reliably.

### After launch
| | Cost |
|---|---|
| Managed plan: hosting, database with backups, code, monitoring, updates (see section 5) | **€200/month** |
| Small fixes, changes, new requests | €70/h, only when you ask |
| AI usage (development and AI features) | Paid by you directly, depending on use |

Changes beyond the agreed scope of a module are billed at €70/h. **During testing, everything is €0.**

---

## What I need from you to plan the data part
1. **Your tool list.** For each tool: what you take from it, how you get it today (export, copy-paste, just looking), how often, and whose account it is.
2. **Meta setup.** Are your clients' ad accounts already shared with your agency's Business Manager? Is your business verified with Meta?
3. **Triple Whale.** Which clients use it, which plan they're on, and whether each client can create a read-only API key for us.
4. **Your weekly numbers.** Which metrics you actually decide on (spend, ROAS, CPA, hook rate…) and whose attribution you trust (Meta or Triple Whale). A screenshot of your weekly report would be ideal.
5. **History.** How far back the data should go when we first connect (3, 6 or 12 months?).
6. **Storing connection keys (for Step 2 only).** For automatic syncing, the platform has to keep Meta and Triple Whale access keys. They'd sit in an encrypted vault that only the sync can read; no person can view them, not even admins. Is that OK with you? Today's rule is "no keys stored anywhere", so this needs your yes.

7. **Managed plan.** Are you happy for me to host it under the Managed plan, or would you prefer it in your own accounts from the start?
