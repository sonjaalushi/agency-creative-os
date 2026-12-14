# 80 · Traceability

| Journey step | Screen | RPC / endpoint | Tables | Tests |
|---|---|---|---|---|
| J1 create client | Add new client dialog | `create_client` | clients, questionnaire_responses, naming_setups, audit_events | e2e J1, acceptance 4 |
| J2 share link | Questionnaire → Share | `create_questionnaire_link`, `revoke_questionnaire_link` | questionnaire_links | acceptance 2, 2d; e2e J1 |
| J2 client opens | `/q/:token` | `get_questionnaire_by_token` | links, responses, clients | acceptance 2a–2c; e2e J1, J2 |
| J2 client saves/submits | `/q/:token` | `save_questionnaire_by_token`, Edge `client-upload` | responses, sources, audit | acceptance 3, 4, 10; e2e J1 |
| J3 manual intake | Questionnaire | `save_questionnaire` | responses, sources | unit validation; manual |
| J4 sources | Assets → Source library | table insert/delete (RLS) + Storage | sources, storage.objects | manual; RLS 1c |
| J4 accounts | Assets → Ad accounts | table insert/delete (RLS) | account_associations | `secrets.test.ts`; CHECK status |
| J5 entries | Brand foundation | insert (draft), `approve_entry`, `reject_entry` | foundation_entries | acceptance 5, 5b, 5c |
| J5 publish | Brand foundation → Publish | `publish_foundation` | foundation_versions, naming_setups | acceptance 6, 6b, 6c, 7, 9; e2e J3 |
| J5 export | Export JSON | `get_published_foundation` | foundation_versions | acceptance 8; e2e J3 (ajv) |
| J6 naming | Naming convention | `mark_naming_set_up`, `return_naming_to_draft` | naming_setups | acceptance 7c |
| Overview | Foundation overview | `get_client_overview` | all | acceptance 3; e2e J1 |
