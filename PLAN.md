# PLAN (autopilot format)

| Milestone | Tasks | Journeys / grid | Status |
|---|---|---|---|
| **M0 walking skeleton** | scaffold, migrations (agencies/memberships/clients + RLS), login, shell, client list, deploy, CI | J1 · Security/Data | ✅ (deploy via CI — see README) |
| **M1 intake** | `schema.ts`, shared form, agency questionnaire, link create/revoke, `/q/:token`, server validation, checklist | J2, J3 | ✅ |
| **M2 registries** | sources (+ private upload), client assets view, account associations, Edge `client-upload` | J4 | ✅ |
| **M3 foundation** | entries CRUD, review queue, approve/reject, publish (immutable), export JSON, `get_published_foundation`, naming card | J5, J6 | ✅ |
| **M4 ship** | RYZE demo seed, SQL acceptance, e2e J1–J3, README, CLAUDE.md | all | ✅ (e2e re-run on deployed URL pending first CI deploy) |

## Next (not Phase 1)
1. Upgrade Supabase to Pro; transfer project + repo to the client's org; disable public sign-ups.
2. Staging Supabase project for previews.
3. Audit log UI; orphan-file cleanup job; Sentry.
4. Module 01 Naming — reads `get_published_foundation`.
