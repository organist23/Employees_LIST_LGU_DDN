# Phase 1 — Employee detail and Offices: test results

Branch `phase-1-detail-and-offices`. Driver: Jest (jest-expo, React Native Testing Library, expo-router/testing-library) plus a manual checklist in Expo Go on the owner's phone (see `.claude/skills/e2e-testing/SKILL.md`).

## Phone checklist

Run 2026-12-10 by the owner in Expo Go (SDK 58) on their Android phone. Result: **all lines pass, screens approved.**

Run with `npx expo start` on a trusted Wi-Fi, open in Expo Go. If an old screen shows, close Expo Go fully and rescan. Expected values come from the approved `docs/seed-report.md` (412 Employees, 26 Offices, 14 Heads of Office). Answer each line pass or fail.

### US-4 Browse Employees by Office

| # | Do | Expect | Result |
|---|---|---|---|
| 4.1 | Look at the bottom of the screen | Two tabs: Search (blue, selected) and Offices | pass |
| 4.2 | Tap Offices | A list of 26 Offices, A–Z, from COA to TOURISM | pass |
| 4.3 | Look at the GSO row | `GSO` in bold, `61 Employees` on the right, `General Services Office` below, then `Head: <a name>` | pass |
| 4.4 | Look at the COA row | `1 Employee` (singular) and `No Head of Office` in gray | pass |
| 4.5 | Count the rows that say `No Head of Office` | 12 (COA, COMELEC, DAR, DILG, DTI, LCR, LYDO, MO, PESO, PNP, SB, TOURISM) | pass |
| 4.6 | Tap HRMO | Title `HRMO`, `Human Resource Management Office` at the top, 11 Employees. The first one has the dark "Head" tag, the rest are A–Z with their Employment Status in gray | pass |
| 4.7 | Tap any Employee in that list | Their detail screen opens (US-3) | pass |
| 4.8 | Press back twice | Back to the HRMO list, then the Offices list at the same scroll position | pass |

### US-3 View an Employee

| # | Do | Expect | Result |
|---|---|---|---|
| 3.1 | Open the HRMO Head from 4.6 | Full name in bold, a dark `Head of HRMO` tag, `Office`: `HRMO` and `Human Resource Management Office`, `Employment Status` | pass |
| 3.2 | Open someone with no middle name (if you know one) | Name reads `LAST, FIRST` with no extra comma or space | pass |
| 3.3 | Open someone who is not a Head | No Head tag | pass |

### CW-1 Find an Employee (seed → search → detail)

| # | Do | Expect | Result |
|---|---|---|---|
| C.1 | Search tab: type a last name you know, tap the result | The detail screen shows their Office (with full name) and Employment Status | pass |

### Regression: Phase 0 US-2 (Search moved into the tabs)

| # | Do | Expect | Result |
|---|---|---|---|
| R.1 | Close Expo Go fully, open the app | Search tab opens, cursor in the search box, keyboard up | pass |
| R.2 | Type a name letter by letter | List narrows with every letter, no visible lag | pass |
| R.3 | Scroll a little, open a result, press back | Same search text and scroll position | pass |
| R.4 | With text in Search, switch to Offices and back to Search | Search text is still there | pass |

### Visual pass (MASTER.md)

| # | Do | Expect | Result |
|---|---|---|---|
| V.1 | Offices list, Office list, detail screen | Navy and blue on white, Atkinson Hyperlegible font, rows easy to tap, pressed rows turn light gray | pass |
| V.2 | Offices list on MDRRMO | The long full name wraps onto two lines, `27 Employees` stays fully visible | pass |
| V.3 | Android Settings → Display size → largest, reopen the three screens | Still readable, nothing overlaps or is cut off (≈360dp check) | pass |

## Automated suite

`npx jest`, 2026-12-10, after all review fixes:

```
Test Suites: 10 passed, 10 total
Tests:       64 passed, 64 total
```

`npm run typecheck`: clean. Each new test was watched failing first, and the mutation checks (dropping the Head-first order, the A–Z order, the second Head, the count, the Head line and the full name) turned the matching tests red.

## Test scope

As planned, except: "tapping an Employee opens their details" on the Office screen asserts the route (`/employee/<id>`). The detail content after that hand-off is asserted by CW-1 in `tests/layout.test.tsx`.

Regression: Phase 0 US-2 lines rerun on the phone (R.1–R.4, pass). Phase 0 US-1 not rerun: seed parsing and tables unchanged (`scripts/seed/names.ts` now reads the same 26 Offices from `src/offices.ts`, and the seed rebuilt to the same 412 Employees and 7 problems).

## Reviews

| Pass | Result |
|---|---|
| Whole-branch review (fresh reviewer) | Ready to merge. 0 Critical, 0 Important. 4 minors deferred (below) |
| `/ponytail-review` | 1 finding: route list duplicated in two test files. Fixed (`b1dcd50`) |
| `/code-review` | (1) Pre-existing from Phase 0: `listEmployees` sorts with SQLite's binary order, so names with Ñ sort after Z. Not fixed here, reported for a fix task. (2) `officeName('constructor')` returned an inherited function. Fixed test-first with `Object.hasOwn` |
| `/security-review` | Not run. The diff adds no input parsing, file, SQL, network or export code. The only trust-boundary file, `scripts/seed/names.ts`, changed a constant list's source, not parsing. The one URL input (`/office/<abbr>`) is only a lookup, now hardened by the fix above |
| UI review | Checked against MASTER.md tokens and the phone visual pass V.1–V.3 |

Deferred minors: the screen tests use a bare Stack instead of RootLayout. The unknown-Office detail test doesn't assert that no full-name line renders. The "Head of <Office>" tag on the detail screen is 12sp.

## Spec coverage

| Condition | Test |
|---|---|
| US-3 full name, Office with full name, Employment Status | `tests/employee-screen.test.tsx` "shows full name, Office with its full name, and Employment Status", checklist 3.1 |
| US-3 Head of Office shows `Head of <Office>` | "a Head of Office shows which Office they head", "an Employee who is not a Head of Office shows no Head line", checklist 3.1, 3.3 |
| US-3 Edit and Delete actions | deferred to Phases 3–4 (roadmap "Deliberately not built") |
| US-3 matches MASTER.md at 360dp and 412dp | checklist V.1, V.3 |
| US-3 rejects stray space or comma | "empty middle name and suffix leave no stray space or comma", checklist 3.2 |
| US-4 Offices A–Z with abbreviation, full name, count | `tests/offices.test.ts` "lists only Offices that have Employees…", `tests/offices-screen.test.tsx` "lists Offices A–Z with full name and Employee count", checklist 4.2, 4.3 |
| US-4 Head line, several Heads comma-separated | "each Office shows its Head of Office", "an Office with two Heads of Office lists both, comma-separated", checklist 4.3 |
| US-4 No Head of Office muted | "an Office with no Head of Office says so", checklist 4.4, 4.5 |
| US-4 Office lists Heads first with tag, then A–Z | `tests/office-screen.test.tsx` "an Office lists its Heads of Office first…", `tests/offices.test.ts` Heads-first test, checklist 4.6 |
| US-4 tapping an Employee opens US-3 | "tapping an Employee opens their details", checklist 4.7 |
| US-4 counts and Heads follow adds, edits, deletes | "counts and Heads of Office follow the roster without a restart" |
| US-4 matches MASTER.md | checklist V.1–V.3 |
| US-4 rejects Office with 0 Employees | "an Office with no Employees is not listed", `tests/offices.test.ts` "an empty roster has no Offices" |
| CW-1 seed → search → detail | `tests/layout.test.tsx` "CW-1: a seeded Employee is found by name and opened", checklist C.1 |
