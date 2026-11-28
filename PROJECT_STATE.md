# PROJECT_STATE: PARALLEL WORLD

Living handoff document. Update it at the end of every phase. Last updated: Phase 2.1 (World Simulation + Seed Localization).

## 1. What this project is
A web app where users create fictional alternate worlds from a "What if" question, make decisions, and fork timelines. Core rule: **a fork never modifies its parent or the original timeline.**

## 2. Current status
| Item | State |
|---|---|
| Version | 2.1.0 |
| Stack | Next.js 15 (App Router), React 19, TypeScript, Tailwind 3 (preflight off; Phase 1.1 CSS reused verbatim), zod |
| Persistence | Browser `localStorage`: `pw-v2` (app state), `pw-lang` (UI language). Phase 1.x `pw-v1` is migrated on first load |
| AI | Provider-independent layer: OpenAI-compatible, Anthropic, demo (templates). Server-side only |
| Languages | UI and world content: en (default), vi, zh (Simplified), ja, ko |
| Forks | Template/hand-written content for the built-in seed world. **AI Fork Engine not built** |

## 3. Roadmap
- Done: 1.0, 1.1 (stabilisation + tests), 2.0 (Next.js foundation + AI World Generator), 2.0.1 (multilingual).
- Done: Phase 2.1 simulation metrics, butterfly-effect news, legacy localStorage normalization, and localized seed world/forks.
- **Next: Phase 2.3 AI Fork Engine** (replace `templateForkContent`; must write in `world.language`).
- Later: character chat, accounts + database (Supabase), real sharing of created worlds, community voting, multiverse features, streaming generation, shared rate limiter.

## 4. Architecture map
```
src/lib/domain/   schema.ts (zod = data model), timeline.ts (pure applyFork, inherited/unique), state.ts, migrate.ts, veritas.ts, forkTemplates.ts, demoWorld.ts
src/lib/i18n/     locales.ts, translate.ts, storage.ts, detect.ts, messages/{en,vi,zh,ja,ko}.ts, content/{demo,fork}.ts   (no app-logic imports)
src/lib/ai/       provider.ts, providers/{openai,anthropic,demo}.ts, prompts.ts, json.ts, worldGenerator.ts, config.ts   (server only)
src/lib/server/   handlers.ts (validation, rate limit, errors), rateLimit.ts
src/lib/client/   api.ts (retry/backoff), store.ts (repository + store), useAppState.ts
src/components/   Shell (nav + language selector), I18n (provider/hook), WorldCard, WorldView, DecisionCard, TimelinePanel, CreateForm, States, Toast, labels.ts
src/app/          pages + api/health, api/worlds/generate
tests/            *.test.ts (node:test) and ui/ (Playwright harness); legacy/phase-1.1 keeps the old app
```
Rules of the road: browser code never imports `lib/ai` or `lib/server`; only `lib/ai/config.ts` and the API routes read `process.env`; no `NEXT_PUBLIC_` variables (all enforced by tests).

## 5. Data model essentials
- `World`: id, question, **language**, name, description, category, premise, coreConcept, rules[], history[], geography, society, technology, characters[], locations[], conflicts[], firstEvent (decision with exactly 3 choices A/B/C, each with a `consequence`), counters, `source` {mode: ai|demo|seed|migrated}.
- `Timeline`: id, worldId, parentId, label, branchPoint {parentEventCount, decisionTitle, choiceId, choiceTitle}, events[] (each has `originTimelineId`; events whose origin is another timeline are **inherited**), `pending` decision, `characterStates` per character id, plus independent `metrics`, `veritasDeviation`, and `butterflyNews` for each fork.
- `AppState` (`pw-v2`, version 2): worlds, timelines, likes, comments, follows, explored, mine, active.
- Old saved worlds without `language` load as `"en"` (zod default).

## 6. Language design (2.0.1)
- **UI language** = React context + `pw-lang`; pure `translate(locale, key, params)` with fallback en then key. Cannot touch world data.
- **World language** = `world.language`, chosen on the Create page (defaults to the UI language until the user picks), sent to `/api/worlds/generate` as `language`. The built-in seed world and its sample forks are rebuilt in the selected UI locale across en/vi/zh/ja/ko; user-created worlds keep their own language.
- Text written into worlds/timelines (demo worlds, template forks, "Choice:" prefix, "Premise established", "Unresolved") comes from `i18n/content/*` using **`world.language`**, never the UI language.
- UI shows a translated name for the original timeline (`displayLabel`) while the stored label stays `"Original timeline"`.
- Data attributes used by tests (`data-act`, `data-v`, `data-c`) stay English and language-neutral.
- AI path: prompt requires the language; reply is checked by `detect.looksLike`; one repair attempt; then retryable `INVALID_OUTPUT`. Demo provider output is not checked.

## 7. Tests (all run in the sandbox; Next.js itself was never run, see 8)
| Suite | Command | Result at last run |
|---|---|---|
| Unit/integration (domain, migration, AI, handlers, security, i18n, language) | `npm test` | 73 passed, 0 failed |
| Browser (real React components + real API handlers; Next replaced by shims) | `npm run test:ui` | 55 passed, 0 failed |
| Typecheck (strict) of lib + API routes | `tsc` (sandbox config) | 0 errors |
Negative controls were run for the i18n guards (hard-coded English text, missing keys, wrong placeholders, untranslated blocks all make tests fail).

## 8. Verified vs not verified
Verified: everything in section 7, including language switching on every page, persistence after reload, byte-identical `pw-v2` across language switches, world language selection (all five), localized forks, localized errors/empty states, mobile layout per language, migration from real Phase 1.1 data.
**Not verified:** `next dev` / `next build` / Tailwind compile / SSR hydration (no network or Next in the sandbox); type-checking of React components (`@types/react` unavailable); real OpenAI/Anthropic calls and the quality of real AI worlds in non-English languages; native-speaker review of translations; rendering with real CJK web fonts.
First thing to do on a networked machine: `npm install && npm run typecheck && npm test && npx playwright install chromium && npm run test:ui && npm run dev`.

## 9. Known issues / limits
- Created worlds live only in the creating browser (no database); share links work only for built-in worlds.
- Rate limiter is in-memory per instance.
- The built-in seed world and sample worlds are English; its forks are English hand-written content.
- Default model names (`gpt-4o-mini`, `claude-sonnet-5-5`) may need changing.
- Server error strings and `/api/health` are English (UI translates by code).

## 10. Conventions
- New UI text: add the key to `messages/en.ts` first, then all other locales (types and tests enforce parity); never hard-code English in components (test scans for it).
- Anything stored in a world/timeline must be written in `world.language` via `i18n/content`.
- Fork logic stays pure (`applyFork` returns new state). Phase 2.3's AI producer must return the same `ForkContent` shape.
- Update this file and the README at the end of every phase.

## 11. Changelog
- 2.1.0: added survival metrics (order/freedom/trust/chaos), baseline deviation, butterfly-effect news to worlds and timelines; added localStorage normalization for older pw-v2 records; simulation updates on every fork; localized seed world and sample fork generation for all five locales; added simulation panel to Overview and Timeline.
- 2.0.1: multilingual UI (5 languages), World Language setting, language-aware generation/validation, localized template content, `lang` attributes, 24 new unit tests and 22 new browser tests. No change to data model except optional `world.language` (default `en`).
- 2.0: Next.js/TypeScript/Tailwind migration, AI World Generator, provider layer, timeline model with branch points and origin tracking, pw-v1 migration.
- 1.1: bug fixes, shared-vs-unique timeline display, 31 e2e tests.
- 1.0: single-file HTML MVP.

## Visual refresh: immersive artwork pass (2026-11-21)
- Added four locally bundled, generated world-cover illustrations under `public/worlds/` (neon city, floating sky-isles, red-moon city, desert kingdom). No remote image requests are required for these covers.
- Discover hero now includes a cinematic neon-city visual with layered orbital accents.
- World cards choose artwork by category, add image shading for readable titles, and animate image zoom/lift on hover.
- Refined global colors, navigation glass effect, card shape/shadows, button styling, spacing and responsive hero layout.
- Existing app logic, world/timeline data model, localStorage keys, and fork logic were not changed in this visual pass.
- Important: this pass adds imagery and visual styling only. It does not complete translation of pre-existing English world content; that remains a separate localization task.
