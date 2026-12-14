# 02 · Product scope and journeys

## MoSCoW

| Must (Phase 1, built) | Should (built if time) | Won't (Phase 1) |
|---|---|---|
| Private client workspaces, RLS, two roles | Team page: invite staff | Any LLM call, two-LLM comparison |
| Questionnaire link (hashed, expiring, revocable) + manual intake → same record | Client file upload via signed URL | Naming generator (Step 01) |
| Server-side required-field validation | Version selector for older foundations | Live Meta / Triple Whale / TikTok connections or sync |
| Client assets (auto from questionnaire), source library, account registry | Audit log (written; UI later) | Internal/external intelligence, strategy, copy, video QA |
| Foundation entries: draft → approve/reject → publish (immutable versions) | | Client accounts / client portal |
| Export JSON + `get_published_foundation` read contract | | |
| Naming card: document ref, mark set up, reset on new version | | |

## Journeys

| ID | Journey | Steps |
|---|---|---|
| J1 | Create client | Add new client → name, website, route → workspace created (response + naming rows, audit) |
| J2 | Client completes via link | Share questionnaire → copy link (shown once) → client opens `/q/:token` → save draft → submit → checklist "submitted: Complete"; links appear in Client assets |
| J3 | Manual intake | Open questionnaire → fill sections → save → submit (same validation) |
| J4 | Registries | Add source (URL or private file) · register account (IDs/names only, "Registering is not connecting") |
| J5 | Foundation review & publish | Add entry (draft) → approve/reject → admin publishes vN (requires submitted intake + ≥1 approved per group) → export JSON; "Propose edit" creates a superseding draft |
| J6 | Naming | Enter naming doc ref → mark set up (needs a published version) → new version resets to required |

## Metrics / events
`audit_events`: create, submit, link_created, link_revoked, approve, reject, publish, naming_set_up, naming_required, archive, invite.
