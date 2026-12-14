# Layer · UI

| Item | Design |
|---|---|
| Structure | `src/pages/*` (one per screen), `src/components/{Shell,ui}.tsx`, `src/questionnaire/*` (schema + shared form), `src/lib/*` (supabase client, hooks, auth, types, secret guard) |
| Routes | `/` → first client · `/c/:id` overview · `/c/:id/questionnaire` · `/c/:id/assets?tab=` · `/c/:id/foundation` · `/c/:id/naming` · `/team` · **public** `/q/:token` (no agency shell) |
| State | TanStack Query per resource; mutations invalidate all client keys |
| Look | Dark green sidebar, mint cards, Lato, status pills (PDF) — Tailwind tokens in `tailwind.config.js` |
| States | Loading, empty, error + retry on every screen; staff sees Publish disabled with reason |
| A11y | Labels on every input, `role=tablist/tab`, dialog `aria-modal` + Esc + focus return, visible focus ring, progress `role=progressbar` |
| Failure modes | Network error → friendly message; expired link → standalone "no longer active" page |
