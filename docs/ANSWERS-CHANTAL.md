# Answers to your questions: Client Foundation and what comes after

**In short:** we build your own web app, keep all the data in one secure EU database that you own, and later connect Meta and Triple Whale directly so the numbers update by themselves every night. No spreadsheets in between. Module 00 is already live for you to try.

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
**This isn't part of Module 00.** Module 00 only records which accounts belong to each client. Here's how the later data module will work:

| | Decision |
|---|---|
| Spreadsheets first? | **No.** We connect directly to Meta and Triple Whale. Every night the platform pulls the latest numbers itself. |
| Manual work | None after setup. A CSV upload stays available as a backup, and for importing old history. |
| Safety | **Read-only** access. The platform can look at the numbers but can never change, pause or spend on an ad. |
| Linking numbers to your strategy | Ad names are built from your approved foundation (Module 01: Naming). The platform can then show results by audience, angle, UMP and so on. **That's why Naming comes before the data module.** |
| TikTok and Atria | They plug in the same way later. Atria is useful for the competitor-ads module. |
| The one waiting period | Meta has to verify your business and approve read access before we can pull client data. It's paperwork and calendar time, not cost. |

## 4. Making changes later
- The platform is built in separate blocks, so a new module or a changed step doesn't break what works.
- **How a change happens:**
  1. You ask for it.
  2. I build it on a test version.
  3. You check it.
  4. It goes live. If something is wrong, we roll back in one click.
- **How long:** small changes take hours to a day. A new question in the questionnaire takes minutes. A new module takes a few weeks, depending on its size.

## 5. Ownership and running costs
- **You own everything:** the code, the database and all the data, in accounts under your agency's name. I move them to you at handover. There are no licences and no lock-in, and any developer can take over.
- **Running costs:**

| What | Cost |
|---|---|
| Website hosting | Free |
| Code storage | Free |
| Database + files + daily backups | Free to start, **about $25/month** with real clients (recommended) |
| Your own web address (optional) | About €15/year |
| Meta / Triple Whale / Atria data access | No extra fee from the platform. Your Triple Whale and Atria plans just need to include API access. |

## 6. Cost and timeline
| Step | Timeline | Price |
|---|---|---|
| **Module 00, Client Foundation** | Live demo **ready now**. About 1 week for your feedback and changes, plus 1–2 days to move it into your accounts | [your price] |
| Module 01, Naming | About 1–2 weeks once we have your naming rules | [later] |
| Module 02, Performance data (Meta + Triple Whale) | About 3–4 weeks of build. Meta's approval runs in parallel | [later] |
| Monthly support (optional) | Fixes and small changes | [your monthly price] |

---

## What I need from you to plan the data part
1. **Your tool list.** For each tool: what you take from it, how you get it today (export, copy-paste, just looking), how often, and whose account it is.
2. **Meta setup.** Are your clients' ad accounts already shared with your agency's Business Manager? Is your business verified with Meta?
3. **Triple Whale.** Which clients use it, which plan they're on, and whether each client can create a read-only API key for us.
4. **Your weekly numbers.** Which metrics you actually decide on (spend, ROAS, CPA, hook rate…) and whose attribution you trust (Meta or Triple Whale). A screenshot of your weekly report would be ideal.
5. **History.** How far back the data should go when we first connect (3, 6 or 12 months?).
6. **Storing connection keys.** For automatic syncing, the platform has to keep Meta and Triple Whale access keys. They'd sit in an encrypted vault that only the sync can read; no person can view them, not even admins. Is that OK with you? Today's rule is "no keys stored anywhere", so this needs your yes.
