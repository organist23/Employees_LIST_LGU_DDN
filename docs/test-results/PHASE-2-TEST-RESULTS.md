# Phase 2 — Dashboard: test results

Branch `phase-2-dashboard`. Driver: Jest (jest-expo, React Native Testing Library, expo-router/testing-library) plus a manual checklist in Expo Go on the owner's phone (see `.claude/skills/e2e-testing/SKILL.md`).

## Phone checklist

Run 2026-12-10 by the owner in Expo Go (SDK 58) on their Android phone, including the full E2E rerun. Result: **all lines pass, screens approved.**

Run with `npx expo start` on a trusted Wi-Fi, open in Expo Go. If an old screen shows, close Expo Go fully and rescan. Expected values come from the approved `docs/seed-report.md` (412 Employees). Answer each line pass or fail.

### US-5 Dashboard counts per Employment Status

| # | Do | Expect | Result |
|---|---|---|---|
| 5.1 | Look at the tab bar | Three tabs: Search, Offices, Dashboard | pass |
| 5.2 | Tap Dashboard | A card with `412` and `Employees`, then six rows in this order: Permanent 111, Casual 34, Co-terminous 5, Job Order 241, Contract of Service 0 (gray), Needs Review 21 | pass |
| 5.3 | Add the six counts | 412, the same as the card | pass |
| 5.4 | Tap Job Order | Title `Job Order`, 241 Employees A–Z by last name, each with their Office in gray | pass |
| 5.5 | Tap any Employee there, then press back | Their detail screen opens. Back returns to the same place in the Job Order list | pass |
| 5.6 | Back to the Dashboard, tap Contract of Service | Title `Contract of Service` and `No Employees with this status` | pass |
| 5.7 | Tap Needs Review | 21 Employees, the Heads of Office with the dark "Head" tag | pass |

### Visual pass (MASTER.md)

| # | Do | Expect | Result |
|---|---|---|---|
| V.1 | Dashboard and a status list | Navy and blue on white, Atkinson Hyperlegible font, rows easy to tap, pressed rows turn light gray | pass |
| V.2 | Android Settings → Display size → largest, reopen the Dashboard | `Contract of Service` and its count fit on one line or wrap cleanly, nothing overlaps (≈360dp check) | pass |

### Full E2E run (Phase 2 completes Part one)

Rerun every line of the earlier checklists on this build, with two updated expectations:

| # | Do | Expect | Result |
|---|---|---|---|
| F.1 | Phase 0 lines 1.1–2.11 (`PHASE-0-TEST-RESULTS.md`). Line 2.7 now opens the full detail screen (Phase 1), not "Details coming soon" | All pass | pass |
| F.2 | Phase 1 lines 4.1–V.3 and C.1 (`PHASE-1-TEST-RESULTS.md`). Line 4.1 now shows three tabs | All pass | pass |

## Automated suite

`npx jest`, 2026-12-10, after all review fixes:

```
Test Suites: 12 passed, 12 total
Tests:       74 passed, 74 total
```

`npm run typecheck`: clean. Mutation checks: hiding zero-count rows turned the Dashboard and count tests red. Dropping `encodeURIComponent` on the status route fails no test, because the test router accepts raw spaces. The device behavior is covered by checklist lines 5.4 and 5.6.

## Test scope

As planned. Regression and the full E2E run: every Phase 0 and Phase 1 line rerun on the phone (F.1, F.2, pass). CW-1 rerun in Jest (`tests/layout.test.tsx`) and on the phone (Phase 1 C.1).

## Reviews

| Pass | Result |
|---|---|
| Whole-branch review (fresh reviewer) | Ready to merge. 0 Critical, 0 Important. 2 minors deferred: the status-route encoding has no failing test (covered by the checklist), and the "1 Employees" label (fixed below) |
| `/ponytail-review` | 1 nice-to-have: the status list and Office list screens are near-copies. Kept: two copies, merge when a third list screen appears |
| `/code-review` | (1)(2) Screen-reader labels said "1 Employees", and status rows read a bare number. Fixed test-first: the labels now read `Job Order, 241 Employees`, and `employeeCount` is shared with the Offices rows. (3) Pre-existing: the Office route isn't URL-encoded. Not fixed: Office abbreviations are the fixed 26 alphanumeric values, and Phase 3 picks Offices from that list |
| `/security-review` | Not run. The diff adds no parsing, file, SQL, network or export code, and touches no trust boundary |
| UI review | MASTER.md tokens only. Phone visual pass V.1–V.2 |

## Spec coverage

| Condition | Test |
|---|---|
| US-5 total and a count per Employment Status, Needs Review included | `tests/dashboard-screen.test.tsx` "shows the total and every Employment Status count, zeros included", `tests/status.test.ts` "counts every Employment Status…", checklist 5.2 |
| US-5 status counts add up to the total | `tests/status.test.ts` "the status counts add up to the total", checklist 5.3 |
| US-5 tapping a status opens its Employees A–Z, tapping one opens US-3 | "tapping a status lists its Employees A–Z with their Office", "tapping an Employee in a status list opens their details", checklist 5.4, 5.5 |
| US-5 counts follow adds, edits, deletes | "counts follow the roster without a restart" |
| US-5 matches MASTER.md at 360dp and 412dp | checklist V.1, V.2 |
| US-5 rejects a hidden 0 status | "a status with 0 Employees opens an empty list", the zero-count assertions, `tests/status.test.ts` "an empty roster has every status at 0", checklist 5.2, 5.6 |
