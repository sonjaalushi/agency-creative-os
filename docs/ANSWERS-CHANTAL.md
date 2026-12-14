# Answers to your questions: Client Foundation and what comes after

**In short:** we build your own web app, keep all the data in one secure EU database, and for the data module, test first with simple CSV uploads, then connect Meta and Triple Whale directly so the numbers update by themselves every night. Module 00 is already live for you to try.

---

## 1. How we build it
- **A custom web app, made only for your agency.** I build it with Claude Code, an AI coding assistant, and review and test every change myself. The AI only helps while building. The platform doesn't need it to run.
- **Why not no-code tools (Airtable, Notion, Bubble)?** They're fast to start but break down on what you need: private files, approved versions that can't be changed, automatic data imports, and owning the code.
- **Why not ChatGPT/Codex instead?** It would work too. It's a choice of tool, not of result. One toolchain keeps things simpler.

## 2. Where everything is stored
- **One private database in the EU (Frankfurt).** It holds clients, questionnaire answers, research, the approved foundation, every published version, and later the ad performance data.
- **Files** (brand books, scripts, research, winning ads) sit in private storage in the same place. There are no public links, and the limit is 50 MB per file.
- **Who sees what:** only your team, each person with their own login. Clients never get an account; they only use their private questionnaire link.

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

## 5. Ownership and maintenance
**Ownership is your choice.** Everything can sit in accounts under your agency's name: the code, the database and the files. There are no licences and no lock-in, and any developer could take over. Tell me which accounts you want it in and I'll move it.

**Maintenance.** Once it's live, a platform like this needs a little regular care:

| What | Why | How often |
|---|---|---|
| Security and software updates | The tools it's built on release fixes | Monthly |
| Checking backups and that everything runs | To catch problems before you notice them | Monthly |
| Platform changes (Meta, Triple Whale) | They retire old versions of their APIs every year or two | When announced |
| Small fixes and tweaks | Normal day-to-day requests | As needed |

That's about **2–4 hours a month** for Module 00, and about **4–6 hours a month** once data connections are live. It can be a small monthly support plan, or charged per hour when needed.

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

**The only cost to expect:** the Supabase paid plan (about $25/month) once real client data goes in, because the free plan has no backups and pauses when unused. Before that, everything stays €0.

## 7. Cost and timeline
**What's built so far (the Module 00 demo): free of charge**, so you can test how it works.

From here on, I build with AI and review and test every step myself. Rate: **€70/h**. Hours are shown as a minimum and maximum so the plan stays realistic.

| Step | Hours (min–max) | Calendar (min–max) | Cost (min–max) |
|---|---|---|---|
| Module 00: your feedback + handover | 6–12 h | 1–3 weeks | €420–840 |
| Module 01: Naming | 8–14 h | 1–3 weeks | €560–980 |
| Module 02, step 1: performance data from CSV | 12–18 h | 1.5–4 weeks | €840–1,260 |
| Module 02, step 2: direct Meta + Triple Whale | 14–22 h | 2–5 weeks, plus Meta's approval time | €980–1,540 |
| **Total** | **40–66 h** | — | **€2,800–4,620** |
| Monthly support (optional, after launch) | 2–6 h/month | — | €140–420/month |

The calendar assumes 1–2 hours of work a day. Changes beyond the agreed scope are billed at €70/h.

**Your own running costs:** €0 during testing. Later: the database at about $25/month, and the AI subscription used for development (yours, about $20–200/month).

---

## What I need from you to plan the data part
1. **Your tool list.** For each tool: what you take from it, how you get it today (export, copy-paste, just looking), how often, and whose account it is.
2. **Meta setup.** Are your clients' ad accounts already shared with your agency's Business Manager? Is your business verified with Meta?
3. **Triple Whale.** Which clients use it, which plan they're on, and whether each client can create a read-only API key for us.
4. **Your weekly numbers.** Which metrics you actually decide on (spend, ROAS, CPA, hook rate…) and whose attribution you trust (Meta or Triple Whale). A screenshot of your weekly report would be ideal.
5. **History.** How far back the data should go when we first connect (3, 6 or 12 months?).
6. **Storing connection keys (for Step 2 only).** For automatic syncing, the platform has to keep Meta and Triple Whale access keys. They'd sit in an encrypted vault that only the sync can read; no person can view them, not even admins. Is that OK with you? Today's rule is "no keys stored anywhere", so this needs your yes.

7. **Ownership.** Which accounts should the platform live in: yours, or should I keep hosting it for you?
