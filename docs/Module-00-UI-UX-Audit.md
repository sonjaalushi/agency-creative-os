# Module 00 Client Foundation: UI/UX Audit

**Date:** 19 Dec 2026
**Scope:** the live app at https://agency-creative-os.pages.dev (demo client "RYZE — demo", agency admin login) and the code in `src/`.
**Method:** combined the **Impeccable `audit`** (technical quality score), the **design-superpowers `design-review`** (visual quality, UX heuristics, WCAG 2.1 AA) and **Anthropic's `design-critique`** from the `design` plugin (first impression, usability, hierarchy, consistency); see section 6.
**Status:** findings only. No app code has been changed.

## How the audit was run

| Check | How |
|---|---|
| Screens | Login, home, foundation overview, questionnaire, assets, brand foundation, naming, roadmap, team. Each at 1440 px (desktop) and 390 px (phone). |
| Automated a11y | axe-core run on every screen after the page had fully loaded. |
| Layout | Horizontal overflow and tap-target sizes measured in the browser. |
| Keyboard | Tab order walked by hand. Dialog and Tabs code read. |
| Speed | Time to first content on a direct load vs. in-app navigation. |
| Public client form (`/q/:token`) | Reviewed from the testing-guide screenshots (06, 09, 22) and the code. No new share link was created, so nothing was written to the database. |
| Context | The project has no PRODUCT.md or DESIGN.md, so this ran at maturity **L0** (no DS compliance pass). Motion is minimal (colour fades, progress bar, spinner), so there is no separate motion pass; motion a11y is covered under A11y. |

---

## 1. Impeccable audit score

| Dimension | Score (0–4) | Why |
|---|---|---|
| Accessibility | **2** | Visible focus ring and labelled inputs. But the muted-text token fails contrast on every page, the dialog has no focus trap, the progress bar has no name, and there is no skip link. |
| Performance | **3** | Small static SPA with a strict CSP. Client pages show only a spinner for about 1.8 s on a direct load (about 0.5 s with in-app navigation). |
| Theming | **3** | One consistent token palette (forest, mint, ink, line, amber, rose) and shared components. A few hard-coded colours (blue Pill). No dark mode, which is fine for now. |
| Responsive | **1** | The 256 px sidebar never collapses. At 390 px, 7 of 9 screens scroll sideways and the content column shrinks to about 134 px. The public client form is fine. |
| Implementation integrity | **3** | Shared `ui.tsx` components, one questionnaire form for agency and client, security enforced on the server, not by hiding UI. Gaps are in a11y behaviour inside components, not structure. |
| **Total** | **12 / 20** | **Acceptable.** Solid on desktop. Not ready for phones or for a strict accessibility check. |

**Implementation integrity verdict:** the structure is sound, so most fixes are one change in one place (a token, `Shell.tsx`, or a component in `ui.tsx`), not page-by-page rewrites.

---

## 2. Design review: aggregated report

**Maturity level:** L0
**Sub-agents run:** Visual Quality Inspector, UX Critic, A11y Auditor (WCAG 2.1 AA). Motion is covered under A11y.
**Total findings:** 21 (P0: 0, P1: 5, P2: 11, P3: 5)

### What's working

1. **Strong security posture shows in the UI.** A strict CSP (`script-src 'self'`) is live. It even blocked our test script until we bypassed it in the test browser. The client form warns "Never share passwords, access tokens or API keys here". Worth copying into every future module.
2. **One consistent visual language.** Forest/mint palette, Lato, 14 px card radius and the shared `Button`, `Pill`, `Field` and `Dialog` components are used on every screen. Primary buttons (white on `forest`, about 11:1) pass contrast easily.
3. **Visible keyboard focus.** `:focus-visible` gives a 2 px `forest-500` ring with an offset on every control (WCAG 2.4.7).
4. **Clear overview hierarchy (H1, H6).** "Foundation overview" leads with a 6/7 checklist and progress bar, then one card per step. You can see what is done and what is next within 3 seconds.
5. **Good system status and empty states (H1, H9).** "Submitted 14 Dec, 10:59 by Client (questionnaire link)" on the questionnaire, the "Nothing waiting for review — use '+ Add manual entry'" empty state, and plain-language upload errors (guide image 09).
6. **Published foundation reads as immutable.** "Version 1 · 14 Dec 2026 · 7 approved entries · immutable snapshot" plus "Edits to draft records do not alter a published version" matches the business rule exactly (H2).
7. **Demo notice.** The amber "Demo data. This client is fictional…" banner stops demo data being mistaken for real client data.

### P0: Blockers

| # | Category | Sub-agent | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| — | None | — | — | No blocker for the current internal, desktop-only use. P1-1 and P1-2 become blockers if the app goes to clients on phones or needs an accessibility statement. | — | — |

### P1: Major (fix this sprint)

| # | Category | Sub-agent | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| 1 | Responsive `[cross-dim]` | Visual + A11y | `src/components/Shell.tsx` (all agency screens) | The `aside w-64` sidebar is always shown. At 390 px the page is 446–591 px wide on 7 of 9 screens (sideways scroll). Content squeezes into about 134 px: the demo banner wraps one word per line and headings and cards are cut off. Fails WCAG 1.4.10 Reflow. | M | Below `lg`, hide the sidebar behind a top bar with a menu button (drawer). Let the main column go full width. One fix in `Shell.tsx` clears all 7 screens. |
| 2 | Contrast, systemic | A11y | `ink-muted` token `#7a8783` (`.eyebrow`, `text-ink-muted`, meta lines, "1 / 6", IDs, helper text) | 3.73:1 on white and 3.43:1 on `mint-50`. Needs 4.5:1 at 11–12 px. Flagged by axe on **every** screen. | S | Darken `ink.muted` in `tailwind.config` to about `#5f6d68` (≥4.6:1 on mint-50). **1 token fix instead of ~100 instance fixes.** |
| 3 | Keyboard | A11y | `Dialog` in `src/components/ui.tsx` (publish, add client, add entry, share) | Focus goes into the dialog and Escape works, but Tab can leave the dialog and reach the page behind it. Fails 2.4.3 and the ARIA dialog pattern. | S | Trap Tab/Shift+Tab inside the dialog. Set `aria-modal="true"` and make the background `inert` while it is open. |
| 4 | Name, role, value | A11y | `Progress` in `ui.tsx` (home, overview, questionnaire, client form) | `role="progressbar"` has no accessible name (axe `aria-progressbar-name`). A screen reader says "progress bar 86%" with no context. | S | Add an `aria-label` prop, e.g. "Foundation checklist: 6 of 7 done" and "Brand & markets: 15 of 25 answers". |
| 5 | Navigation (H6, IA) | UX Critic | Sidebar | The sidebar lists only "Foundation overview" and "Brand foundation". Questionnaire, Assets and Naming are reachable only through overview cards, so users have to remember the path, and on those pages the sidebar highlights nothing. | S | Add Questionnaire, Assets & sources and Naming under "00 / Foundation" and mark the active one with `aria-current="page"`. |

### P2: Minor (fix before handoff)

| # | Category | Sub-agent | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| 1 | Keyboard | A11y | All agency screens | No skip link. A keyboard user tabs through the client select, Add client, 2 nav links, 6 roadmap links and Team before reaching the content. | S | Add a "Skip to content" link as the first item in `Shell.tsx`, pointing to `<main id="main">`. |
| 2 | Landmarks | A11y | `/login` (and forgot password) | No `<main>` landmark, so all content sits outside landmarks (axe `region`). | S | Wrap the login card in `<main>`. |
| 3 | Headings | A11y | `/roadmap/:slug` pages | No `<h1>` (axe `page-has-heading-one`). | S | Make the module title the `<h1>`. |
| 4 | Target size | A11y | "Sign out" (43×16), "Back" (30×17), "Forgot password?" (95×16), "Invited? Create your account" (154×16) | Text links well below the 24×24 minimum (WCAG 2.5.8) and the 44 px touch guideline. | S | Add padding (`py-2 px-1` or `min-h-[44px]` on touch) without changing the visual size. |
| 5 | Keyboard | A11y | `Tabs` in `ui.tsx` (questionnaire sections) | Uses `role="tab"` but has no arrow-key movement, no `aria-controls`, and every tab is in the Tab order. Behaves differently from what the role promises. | S | Either add the ARIA tabs pattern (arrows, roving `tabindex`, `aria-controls`/`tabpanel`) or drop the tab roles and use plain buttons with `aria-pressed`. |
| 6 | Link purpose | A11y + UX | Overview ("Review" ×7), Brand foundation ("Propose edit" ×7) | Identical labels. Screen-reader link lists read "Review, Review, Review…". | S | Add hidden context: `aria-label="Review client questionnaire"` and "Propose edit to Energy". |
| 7 | Status (H1) | UX Critic | Direct load of any client page | Only a spinner for about 1.8 s. No skeleton, so the page looks empty, then jumps. | M | Skeleton cards in the page layout, and keep the shell (sidebar and heading) visible while data loads. |
| 8 | Motion a11y | A11y | `index.css`, `Progress`, `Spinner` | No `prefers-reduced-motion` handling. The risk is low (short fades, spinner), but it is not addressed. | S | Add a global `@media (prefers-reduced-motion: reduce)` rule that shortens transitions and slows the spinner. |
| 9 | Visual / layout | Visual | Questionnaire sticky action bar (`QuestionnaireForm.tsx:100`) | The sticky bar sits over the chip groups while scrolling, with only a thin border. In the screenshot it covers half of "Primary acquisition channels". | S | Add a top shadow or fade above the bar and bottom padding to the form equal to the bar height, so the last field is never hidden. |
| 10 | Consistency (H4, H5) | UX Critic | Questionnaire actions: "Save answers · Previous · Next section · Re-submit" | "Re-submit" has the same weight as navigation and sits next to Save. It is easy to press by mistake, and it is not clear whether Save also resubmits. | S | Move Re-submit to the right, or behind the final section. Add a one-line hint: "Save keeps a draft. Re-submit notifies the team." |
| 11 | Data hygiene | UX Critic | Client selector | The list holds "Sonja", "TEST 123" and "TEST 14" next to the demo client. Confusing during a demo. Data, not UI. | S | Archive or delete the test clients before demos (the RYZE demo reset task already covers this). |

### P3: Cosmetic (fix when possible)

| # | Category | Sub-agent | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| 1 | Theming | Visual | `Pill` blue tone in `ui.tsx` | Hard-coded `#e4ebf6` / `#2b4a7a` outside the token palette. | S | Add a `sky` (or `info`) token to `tailwind.config` and use it. |
| 2 | Contrast | A11y | Sidebar "DESIGN" badges on the roadmap | Small, low-contrast text on `forest`. Decorative status, but unreadable for some users. | S | Raise the badge text to `mint-100` or reduce the opacity of the badge background instead. |
| 3 | Noise (H8) | UX Critic | Brand foundation entry cards | Every card shows "ID fe64476b" etc. Useful for developers, noise for the agency team. | S | Show the ID only on hover or in a "Details" disclosure, or behind Export JSON. |
| 4 | Copy (H2) | UX Critic | Sidebar footer "One database. One approved foundation per client version." | Reads like an architecture note, not help for the user. | S | Remove it, or replace with something useful (help link, version, support contact). |
| 5 | Layout | Visual | Questionnaire section tabs | Six tabs wrap onto two uneven rows at 1440 px. | S | Use a numbered stepper in one row, or a vertical step list on the left of the form card. |

> **Effort** S = under an hour, M = half a day, L = more than a day.
> **Cross-dim:** P1-1 (sidebar) is one root cause behind the reflow failure, cut-off content and sideways scroll. It is listed once.
> **Recurring → systemic:** P1-2 (contrast) is one token change that fixes every instance.

### Summary

Module 00 is a clean, consistent desktop tool with a clear checklist flow and security that is visible to users. The two big gaps are **phones** (the fixed sidebar breaks 7 of 9 agency screens) and **accessibility basics inside the shared components** (muted-text contrast, dialog focus trap, progress bar name, tabs and skip link). Almost all fixes sit in three files: `tailwind.config`, `Shell.tsx` and `ui.tsx`. About 1.5–2 days fixes every P1 and P2.

---

## 3. Public client form (`/q/:token`)

Reviewed from guide images 06, 09 and 22 and from `ClientForm.tsx`:
- It has no sidebar and uses `max-w-3xl px-4`, so it should hold at 390 px. This is **not measured live**, because that would need a new share link.
- It shares `QuestionnaireForm`, so P1-2 (contrast), P1-4 (progress name), P2-5 (tabs) and P2-9 (sticky bar) apply here too.
- Its copy is good: link expiry date, "save a draft any time", and the no-credentials warning.

## 4. Recommended fix order (Impeccable commands)

| Step | Command | Covers | Effort |
|---|---|---|---|
| 1 | `impeccable adapt` on `Shell.tsx` | P1-1, P2-4 (tap targets) | M |
| 2 | `impeccable harden` on `ui.tsx` + `tailwind.config` | P1-2, P1-3, P1-4, P2-1, P2-2, P2-3, P2-5, P2-8 | M |
| 3 | `impeccable clarify` | P1-5 (nav labels), P2-6, P2-10, P3-4 | S |
| 4 | `impeccable layout` | P2-7 (skeletons), P2-9, P3-5 | M |
| 5 | `impeccable polish` | P3-1, P3-2, P3-3, then re-run this audit | S |

After the fixes, re-run axe at 1440 and 390 px. The target is **zero axe violations** and **no horizontal overflow**, and the Impeccable score should reach about 16–17/20.

## 6. Anthropic `design-critique` (design plugin)

A second opinion using Anthropic's critique framework. It confirms sections 1–2 and adds **6 new findings** (marked **NEW**).

### Overall impression
Calm, trustworthy and clearly "agency-grade": the forest/mint palette and big black headings feel premium, and the overview tells you in two seconds where the client stands (6/7). The biggest opportunity is **guiding the next action**. Done steps and pending steps currently look and act the same.

### First impression (2 seconds)
- **What draws the eye first:** the H1 "Foundation overview" and the large "6/7". Correct. That is the question an account manager has.
- **Purpose:** clear on every screen thanks to the eyebrow + H1 + one-line description pattern.
- **Emotional reaction:** organised and serious. Right for a client-data tool.

### Usability

| Finding | Severity | Recommendation |
|---|---|---|
| **NEW** The one pending checklist step ("07 Naming convention set up") has the same small outline "Review" button as the six completed steps. The next thing to do is not emphasised. | 🟡 Moderate | Give the first incomplete step a primary button with a verb ("Set up naming →"). Completed rows can drop to a quiet "View" link. |
| **NEW** Numbering contradicts itself. Naming is "07" in the checklist, "06 · Standardization" on the card and "01 · Naming convention" in the roadmap sidebar. Users who say "step 6" will mean different things. | 🟡 Moderate | Use numbers in one place only (the checklist), or drop numbers on the cards and roadmap. |
| **NEW** Assets › Client assets lists 9 rows of equal weight, and 8 say "Not supplied". The two supplied items are lost among empties, and the same URL appears twice under Brand landing pages. | 🟡 Moderate | Add a summary line ("2 of 9 supplied"), sort supplied items first, collapse empty ones into a "Still missing" list with a "Request from client" action. Deduplicate URLs on display. |
| Sidebar misses Questionnaire, Assets and Naming (same as P1-5). | 🟡 Moderate | See P1-5. |
| Phone layout broken (same as P1-1). | 🔴 Critical once clients or staff use phones | See P1-1. |

### Visual hierarchy
- **Reading flow:** banner → eyebrow → H1 → checklist → card grid. Logical, top to bottom.
- **Emphasis:** good for status, weak for action. The only filled buttons on the overview are "Open questionnaire" (already submitted) and the active nav item. The primary colour is spent on a finished step.
- **Whitespace:** generous and even inside cards.

### Consistency

| Element | Issue | Recommendation |
|---|---|---|
| **NEW** Page width | The demo banner runs to 1408 px, but the content stops at about 1310 px (overview, assets) or 1180 px (questionnaire). Three different right edges. | One max-width container for banner and content on every page. |
| **NEW** Status pills | "Complete", "Submitted", "Pending" and "Setup / review required" use about 11 px text in green-on-mint or amber-on-cream. They read as faint and vary in wording for the same idea. | One `StatusPill` with fixed wording (Done · In review · To do) and ≥4.5:1 text. |
| Buttons | Primary, outline and text styles are used consistently. | Keep. |
| Numbering | See the usability table. | — |

### Accessibility
- **Colour contrast:** primary buttons and headings pass. Muted text and small pills fail (P1-2, plus the pill note above).
- **Touch targets:** buttons are fine (about 32–40 px). Text links are too small (P2-4).
- **Text readability:** body 14–16 px Lato with comfortable line height. Eyebrows at 11 px uppercase are at the lower limit.
- **Alt text:** no informative images in Module 00. N/A.

### What works well
- The eyebrow → H1 → description pattern on every page makes orientation instant.
- The checklist + progress bar + "6/7" is the right summary for an account manager.
- Empty states tell you what to do next ("Use '+ Add manual entry' to propose research").
- The brand foundation board (Audience, Persona, Angles, Sub-angles, UMP, UMS) mirrors how the agency already thinks, so the domain language matches (H2).

### Priority recommendations
1. **Make it work on phones** (P1-1). This is the largest gap, and it is one file.
2. **Point at the next action.** Primary button on the first incomplete checklist step, and one numbering system. Small effort, large clarity gain.
3. **Fix the readability tokens.** Darker muted text plus one accessible `StatusPill` (P1-2 and the pill note).

> These 6 new findings fit in the existing fix order: next action, numbering and the assets summary go with **`clarify`/`layout`**. Page width and the status pill go with **`polish`**.

## 5. Evidence

The screenshots and the raw axe/layout report are in the session scratchpad, not in the repo. The screens can be re-captured at any time from the live app with the demo login.
