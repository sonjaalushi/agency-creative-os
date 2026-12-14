# 00 · Brief

**Problem.** A performance creative agency onboards each client by collecting brand, product, audience and account information, then turning research into an approved brand foundation (audiences, personas, angles, mechanisms) that later modules (naming, strategy, copy, video QA) depend on. Today this lives in a local HTML prototype with no security, persistence or sharing.

**Users.** `agency_admin` (Chantal: everything incl. publish + invite), `agency_staff` (edit, approve/reject, no publish, no archive). Clients have no accounts; they use a per-client questionnaire link.

**Jobs to be done.** Create a private client workspace → collect intake (link or manual) → register assets, sources and accounts → draft, review and publish a versioned foundation → expose the approved version to future modules.

**Constraints.** Free tier, client owns code/DB/hosting, EU data residency, private files only (≤ 50 MB), never store credentials, English UI, live demo by 14:00 Europe/Tirane.

**Success metric (today).** Chantal creates a client, sends a link, the client submits from another browser, Chantal adds entries, approves, publishes v1 and exports JSON — on the deployed URL.

## Assumptions (logged, not asked)

| # | Assumption | Why / how to revisit |
|---|---|---|
| A1 | Supabase project created in the organisation connected to this session (`agency-creative-os`, eu-central-1). Transfer to the client's org via Supabase "Transfer project". | Brief asks for client-owned accounts; transfer is one click. |
| A2 | Agency name "Performance Creative Agency"; demo users `admin@demo.agency` / `staff@demo.agency`. | Rename in `agencies`; invite real staff from Team page. |
| A3 | Sign-up is open but grants **no** access unless the email was invited. | Disable public sign-ups in Supabase Auth once staff are onboarded. |
| A4 | Staff may create clients, edit, approve/reject; only admin publishes and archives. | Brief §2. |
| A5 | Agency may keep editing the questionnaire after the client submits; status stays `submitted`. The client link is read-only after submit. | Avoids losing late corrections. |
| A6 | A sub-angle may point at a draft main angle while drafting, but approval requires a parent. | Lets Chantal draft a whole tree at once. |
| A7 | "Questionnaire shared" step = any link ever created, or a submitted/edited manual intake. | Matches PDF p.1 wording. |
| A8 | Links are 64-hex tokens (32 random bytes), 30-day default expiry, max 90. | Brief §4. |
| A9 | Client uploads go through the `client-upload` Edge Function (signed upload URL); executable/HTML/SVG files are refused. | Brief §5. |
| A10 | Deploy from CI (GitHub Actions + wrangler) because this build session's proxy cannot perform Cloudflare's asset-upload step. | See 50-DELIVERY-OPS. |
