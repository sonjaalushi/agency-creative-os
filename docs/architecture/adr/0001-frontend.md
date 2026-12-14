# ADR 0001 · Frontend: Vite + React + TypeScript SPA
Status: accepted (decided in brief)

| Option | Verdict |
|---|---|
| **Vite + React + TS, Tailwind, TanStack Query, react-hook-form + Zod** | ✅ Static build → free hosting anywhere, large hiring pool, fast to build |
| Next.js (SSR) | ✗ Rejected: needs a server runtime; no SSR/SEO need for an internal, logged-in tool |

Note: shadcn/ui CLI was not run under the time-box; equivalent small Tailwind primitives live in `src/components/ui.tsx` (same API shape, can be swapped for shadcn later).
