# Layer · Data

| Table | Key rules |
|---|---|
| agencies, memberships, invitations | membership = tenancy boundary (`is_member`, `is_admin`) |
| clients | name/website editable by members (column grants); status/archive via RPC |
| questionnaire_schema_versions | required/allowed/link lists per version |
| questionnaire_responses | 1 per client; answers jsonb object; status draft/awaiting_client/submitted |
| questionnaire_links | `token_hash` (sha256 hex) unique; expires/revoked |
| sources | origin questionnaire (rebuilt on every save) / agency; `storage_path` must start with `{client_id}/` |
| account_associations | status CHECK = `unconnected` (Phase 1) |
| foundation_entries | guard trigger: only draft editable; approved → superseded only; parent must be a main angle of same client |
| foundation_versions | immutable (update/delete/truncate triggers) |
| naming_setups | 1 per client; reset to required on publish |
| audit_events | append-only |

All tables: `id, agency_id, created_at, updated_at, created_by`; child `agency_id` forced from client by trigger. Storage bucket `client-files` private, 50 MB, RLS by first folder = client id.
