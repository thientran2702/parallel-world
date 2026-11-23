# PARALLEL WORLD — Phase 2.1 Check Report

## Implemented
- Added `metrics` to each World and Timeline: `order`, `freedom`, `trust`, `chaos` (integer 0–100).
- Added `veritasDeviation` (integer 0–100, displayed as a percentage).
- Added two localized butterfly-news items to each world and three to each generated fork.
- New AI- and Demo-generated worlds receive simulation values in `toWorld`; every fork receives branch-specific values in `applyFork`.
- Added deterministic, rule-based metric changes based on the selected choice and resulting events. Parent and sibling timelines remain immutable.
- Added `normalizeAppState` before `pw-v2` schema validation. Legacy records missing simulation fields are upgraded and persisted by the normal repository hydration flow.
- Added full five-locale seed content for VERITAS (en, vi, zh, ja, ko). Switching UI language rebuilds the built-in VERITAS timeline and sample forks in that language while preserving existing fork IDs and simulation values. User-created worlds are not rewritten.
- Added the Simulation Panel to World Overview and Timeline views.
- Updated unit tests and project handoff documentation.

## Checks completed in this environment
- TypeScript/TSX syntax transpilation: 67 files checked, zero syntax errors.
- Locale dictionary parity: 188 message keys match across all five locales.
- VERITAS localized data shape: all five locales contain the expected rules, history, characters, locations, conflicts, and three first-event choices.
- Language detector smoke check: full VERITAS world content is recognized in each of the five locales.
- Simulation smoke check: A/B/C VERITAS forks produce three distinct metric states, each with 0–100 values and three butterfly-news items.

## Checks blocked by missing dependencies
- `npm install --no-audit --no-fund` timed out in the build environment.
- `npm test` could not start because package `tsx` is not installed.
- `npm run build` could not start because Next.js (`next`) is not installed.
- Full project typecheck and Next.js production build therefore remain **unverified** here. No successful build is claimed.

## Required local verification
Run from the extracted project directory on a machine with registry access and Node.js 20+:

```bash
npm.cmd install
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

If all commands pass, start the app with `npm.cmd run dev` and verify language switching plus an A/B/C fork on VERITAS.

## Model limitation
The four indicators and butterfly news are deterministic prototype simulation rules, not yet an AI Fork Engine or a validated social-science model. A future phase can replace the rule-based producer while keeping the same stored data contract.
