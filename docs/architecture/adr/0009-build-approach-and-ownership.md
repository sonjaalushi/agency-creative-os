# ADR 0009 · How it is built, and who owns it
Status: accepted for Module 00. Ownership transfer happens at handover.

## Build approach
| Option | Verdict |
|---|---|
| **Custom web app, built with Claude Code by a developer who reviews and tests every change** | ✅ Fits a multi-module platform; code is standard, any developer can take it over |
| Claude Code **and** Codex, switched per task | ✅ Decided with Sonja on 2026-12-14. Both read the same rules (`CLAUDE.md` = `AGENTS.md`, kept identical by `verify.sh`) and pass the same CI gates |
| No-code (Bubble, Airtable + Softr, Notion) | ✗ Fast start, but weak on private files, versioning rules, API sync and owning the code |
| App builders (Lovable, Replit) | ✗ OK for prototypes; harder to enforce the security and immutability rules, and the platform hosts the code |

The AI assistant is only used while building. The running platform doesn't depend on it.

## Ownership
Everything is moved into accounts in the agency's name at handover:
- the GitHub repository (code)
- the Supabase project (database and files, EU)
- the Cloudflare Pages project (website)
- later, the Meta developer app

The developer keeps collaborator access only for as long as a support agreement runs. There are no licences.

## Running cost
See `60-COST.md`. It comes to about $25/month at real use (Supabase Pro, which includes daily backups). Website hosting and the code repository are free. The platforms' APIs charge nothing for reading data, but the plans the agency already pays for (Triple Whale, Atria) must include API access.

## AI models inside the platform (Modules 03–06)
The model is chosen per task. Every LLM call goes through one server-side function (`supabase/functions/ai-*`). That function:
- reads the provider and model from a config row;
- uses versioned, approved prompts;
- validates every output against a JSON schema;
- keeps provider keys in the vault (ADR 0008).

Changing the model for a task is a config change, not a rebuild.
