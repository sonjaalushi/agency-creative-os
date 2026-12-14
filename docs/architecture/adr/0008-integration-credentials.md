# ADR 0008 · Where connection keys live
Status: proposed. It needs Chantal's OK, because it changes a Phase 1 rule.

## Context
In Phase 1 the rule is that no passwords, tokens or API keys are stored anywhere (CLAUDE.md). Direct connections (ADR 0007) cannot work without a Meta system-user token and Triple Whale and Atria API keys.

## Options
| Option | Verdict |
|---|---|
| Keys in a normal table column | ✗ Breaks the rule, and anyone with database read access could see them |
| Keys typed into the questionnaire by clients | ✗ Forbidden by the brief |
| **Keys in Supabase's encrypted vault or as Edge Function secrets. Only the sync functions can read them. An admin enters a key once through a server-only form and can never view it again.** | ✅ Chosen |
| A paid connector holds the keys (ADR 0007 option C) | ✗ For now: a third party would hold client access |

## Decision
Keys live only in the vault or in function secrets. There is never a key column in a table, and a key never reaches the browser. The account registry keeps storing IDs and display names only. It gains a `connection_status` field plus the date of the last successful sync.

## Guard
`verify.sh` keeps its "no credential columns" check, and gains a new check: only `supabase/functions/sync-*` may read vault secrets.
