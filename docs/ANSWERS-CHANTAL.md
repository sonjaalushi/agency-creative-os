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

## 6. Cost and timeline
**Running costs:** we start on **free plans** (website, code, database). We'll pick the paid database plan once we use it with real clients.

The free database plan has two limits:
- It **pauses after a week without use.** Waking it up takes a click.
- It has **no automatic daily backups.**

That's fine for testing, but not for real client data.

**Build time and price.** I build with AI, which writes most of the code, and review and test every step myself. My hours go to planning, reviewing, testing and our feedback rounds. Rate: **€70/h**. Each step can also be agreed as a fixed price.

| Step | Working hours | Calendar (1–2 h/day) | At €70/h | Fixed price |
|---|---|---|---|---|
| **Module 00, Client Foundation:** built, live demo ready now | — | — | — | [build price] |
| Module 00: your feedback and changes | 4–8 h | about 1 week | €280–560 | €600 (together with the next row) |
| Module 00: move to your accounts and set up your team | 2–4 h | 2–3 days | €140–280 | (included above) |
| Module 01: Naming (once we have your naming rules) | 8–14 h | 1.5–2 weeks | €560–980 | €900 |
| Module 02, step 1: performance data from CSV | 12–18 h | 2–2.5 weeks | €840–1,260 | €1,100 |
| Module 02, step 2: direct Meta + Triple Whale connection | 14–22 h | 2–3 weeks, plus Meta's approval time | €980–1,540 | €1,300 |
| Monthly support (optional) | 3 h included | — | — | €210/month, extra hours €70 |

Changes beyond the agreed scope of a step are billed at €70/h.

**Your own running costs**

| What | Cost |
|---|---|
| Website, code storage, database | Free plans for now. Database about $25/month once used with real client data (adds daily backups) |
| AI subscription used for development | Paid by you, from about $20 to about $200/month depending on usage |
| Your own web address (optional) | About €15/year |

---

## What I need from you to plan the data part
1. **Your tool list.** For each tool: what you take from it, how you get it today (export, copy-paste, just looking), how often, and whose account it is.
2. **Meta setup.** Are your clients' ad accounts already shared with your agency's Business Manager? Is your business verified with Meta?
3. **Triple Whale.** Which clients use it, which plan they're on, and whether each client can create a read-only API key for us.
4. **Your weekly numbers.** Which metrics you actually decide on (spend, ROAS, CPA, hook rate…) and whose attribution you trust (Meta or Triple Whale). A screenshot of your weekly report would be ideal.
5. **History.** How far back the data should go when we first connect (3, 6 or 12 months?).
6. **Storing connection keys (for Step 2 only).** For automatic syncing, the platform has to keep Meta and Triple Whale access keys. They'd sit in an encrypted vault that only the sync can read; no person can view them, not even admins. Is that OK with you? Today's rule is "no keys stored anywhere", so this needs your yes.

7. **Ownership.** Which accounts should the platform live in: yours, or should I keep hosting it for you?
