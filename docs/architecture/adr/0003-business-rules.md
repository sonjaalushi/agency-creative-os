# ADR 0003 · Business rules in Postgres functions + RLS
Status: accepted

| Option | Verdict |
|---|---|
| **Security-definer RPCs + RLS + triggers; Edge Function only for signed uploads** | ✅ Rules hold for every client (UI, scripts, future modules); testable in SQL |
| Rules in the React app | ✗ Rejected: hiding UI is not security |

Consequences: each RPC checks membership/role itself; table writes for status changes are revoked; new functions are **not** executable until granted (default privileges revoked).
