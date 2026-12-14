# Layer · API + backend (Postgres RPC)

| RPC | Who | Rule |
|---|---|---|
| `my_context()` | authenticated | user + memberships |
| `create_client(name, route, website?, agency?)` | member | client + response (`draft`/`awaiting_client`) + naming row + audit |
| `archive_client(id)` | admin | archive + revoke links |
| `create_questionnaire_link(client, days=30)` | member | revokes old, stores SHA-256 only, returns token once |
| `revoke_questionnaire_link(link)` | member | |
| `get_questionnaire_by_token(token)` | **anon** | returns `{client_name, schema_version, answers, status, expires_at}` only; `link_invalid` otherwise |
| `save_questionnaire_by_token(token, answers, submit)` | **anon** | drops unknown keys, size cap, server required check, sync sources, audit |
| `save_questionnaire(client, answers, submit)` | member | same core (`_save_answers`) |
| `approve_entry` / `reject_entry` | member | draft only; approving a superseding draft marks old `superseded` |
| `publish_foundation(client, notes)` | **admin** | needs submitted intake + ≥1 approved per group; snapshot; naming → required |
| `get_published_foundation(client, version?)` | member | read contract `contracts/foundation.v1.schema.json` |
| `mark_naming_set_up` / `return_naming_to_draft` | member | needs a published version |
| `get_client_overview(client)` | member | checklist (7) + card counts |
| `invite_member(email, role)` | admin | invitation; auto-membership on sign-up |
| Edge `client-upload` | public (token) | validates token → signed upload URL into private bucket |
