# SPEC — Module 00 · Client Foundation (Phase 1)

Source of truth: `Client_Foundation_Engineer_Handoff.pdf` (11 screens) + build brief. Architecture: `docs/architecture/`.

## Scope
Build now (PDF p.11): private client workspaces + roles · working questionnaire link + manual intake → same record · asset, source and account registries · manual taxonomy editing, review and versioned publishing · approved version readable by future modules (export + read API).
Out of scope: LLM research/comparison, naming generator, live ad-platform connections, intelligence, strategy, copy, video QA.

## Roles
| Action | agency_admin | agency_staff | client (link) |
|---|---|---|---|
| See clients / data of own agency | ✅ | ✅ | only own brand name + own answers |
| Create client, edit questionnaire, registries, entries | ✅ | ✅ | answers only |
| Approve / reject entries | ✅ | ✅ | — |
| Publish foundation, archive client, invite staff | ✅ | — | — |

## Acceptance (brief §8) → evidence
| # | Check | Evidence |
|---|---|---|
| 1 | No reads without login; anon only token RPCs | acceptance.sql §1, e2e J2, verify.sh grant check |
| 2 | Link shows only its client; revoked/expired → expired page + RPC error | acceptance.sql §2a–2e, e2e J2 |
| 3 | Client submit → checklist "submitted: Complete" | acceptance.sql §3, e2e J1 |
| 4 | Server rejects missing required | acceptance.sql §4 |
| 5 | Approved entry not editable in place; Propose edit → new draft | acceptance.sql §5, 5b, 5c |
| 6 | Publish blocked until six groups; versions immutable | acceptance.sql §6, 6b, 6c |
| 7 | v2 keeps v1; naming reset | acceptance.sql §7–7c |
| 8 | Export JSON: version, date, stable IDs, validates | acceptance.sql §8, e2e J3 (ajv vs contract) |
| 9 | Staff cannot publish; admin can | acceptance.sql §9, e2e J3 |
| 10 | No credential storage | verify.sh, schema.test.ts, server drops unknown keys (acceptance §10) |
