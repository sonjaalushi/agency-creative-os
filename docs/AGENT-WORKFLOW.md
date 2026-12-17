# How we build with AI agents (and keep token use down)

Applies to Claude Code (main tool) and Codex. The goal is to use the expensive model only for thinking, the mid model for building, the cheap model for running things, and to start each task with a clean context.

## 1. Models per phase

| Phase | Who | Model | Why |
|---|---|---|---|
| Plan a request | `planner` agent / plan mode | Opus | Design mistakes are the expensive ones |
| Build one task | `implementer` agent | Sonnet | Most of the tokens; Sonnet is enough for following a clear task |
| Run checks | `tester` agent | Haiku | Runs commands and summarises output |
| Review before commit | `reviewer` agent | Sonnet | Reads the diff only |
| File search | built-in `Explore` agent | (built-in) | Keeps search output out of the main context |

- The main session uses `opusplan` (set in `.claude/settings.json`): Opus while in plan mode, Sonnet once execution starts. To override for one session: `claude --model sonnet`.
- Agent files are in `.claude/agents/`. Each has a `model:` line with a short name (`opus`, `sonnet`, `haiku`), so they follow the newest version automatically. `scripts/verify.sh` fails if one is missing.
- **Check the routing really happens.** After the first run of a new setup, look at usage per model (`/cost` or the usage page in the Console). If subagents still show Opus, the routing was ignored. Report it, and fall back to starting the session with `--model sonnet` for build work.

## 2. Architecture effort: M by default

When using `/product-architect` in this repo:

- **Profile M is the default.** Use L only for client-facing or regulated work, or when asked.
- **Full 11-role council only on L.** On S/M run 3–4 relevant roles (for example security, data, product, cost) in one pass.
- ADRs only for choices that are hard to reverse (database, auth, storage, integrations, money), not for every library.

## 3. Build loop: one fresh agent per task

When using `/autopilot` (or building by hand from a plan):

1. `planner` writes 3–8 small tasks, each naming its files, its one layer doc and its check.
2. For each task, start a **new** `implementer` that receives only that task text and that one layer doc. Don't continue in the same long session.
3. `tester` runs the checks. On failure, a new implementer gets the task plus the failure lines.
4. At a milestone, `reviewer` checks **only the diff since the last milestone**, not the whole architecture pack. Run the full `/product-architect review` only before a release to Chantal.
5. Commit after each green task (small commits are cheap to review and to undo).

## 4. Codex

Codex reads `AGENTS.md` (identical to `CLAUDE.md`). It has no agent files, so pick the model by hand: a strong reasoning model for planning, a cheaper coding model for implementation tasks, and paste in the same task text the planner wrote.

## 5. Mixing vendors (optional, later)

OpenCode can route plan / build / review to different vendors' models via `opencode.json`. The savings show mostly on repetitive implementation work, not on design. We stay with the setup above until usage data shows a real need.
