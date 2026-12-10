# Phase 0 — Seed and search: test results

Branch `phase-0-seed-and-search`. Driver: Jest (jest-expo, React Native Testing Library, node:sqlite) plus a manual checklist in Expo Go on the owner's phone (see `.claude/skills/e2e-testing/SKILL.md`).

## Phone checklist

Run 2026-12-10 by the owner in Expo Go (SDK 58) on their Android phone. Result: **all lines pass, screens approved.** First attempt showed the Task 1 placeholder: Expo Go was still running the old in-memory bundle after the dev server restarted. A full close of Expo Go and rescan fixed it (environment, no code change).

Run with `npx expo start`, open in Expo Go. Expected values come from the approved `docs/seed-report.md` (412 Employees). Answer each line pass or fail.

### US-1 Seed

| # | Do | Expect | Result |
|---|---|---|---|
| 1.1 | First open of the app | "Loading employees" briefly, then the search screen | pass |
| 1.2 | Scroll to the very bottom of the list | The list holds all Employees, A–Z by last name. The last one starts with a letter near Z | pass |
| 1.3 | Close Expo Go fully, open the app again | Same list, nothing doubled. Searching a last name you know shows that person once | pass |

### US-2 Search

| # | Do | Expect | Result |
|---|---|---|---|
| 2.1 | Open the app | Search box at the top already has the cursor, keyboard is up | pass |
| 2.2 | Type a last name you know, one letter at a time | The list shrinks with every letter, no visible lag, no Enter needed | pass |
| 2.3 | Look at a result | Line 1: `LAST, FIRST MIDDLE` in bold with the typed letters in blue and underlined. Line 2: `Office · Employment Status` in gray | pass |
| 2.4 | Type a first name, a space, then part of the last name | That person is found. Word order doesn't matter | pass |
| 2.5 | Type a name with Ñ as plain n (if one exists in the roster) | The Ñ name is found | pass |
| 2.6 | Search for an MDRRMO or HRMO head | The row shows a dark "Head" tag after the name | pass |
| 2.7 | Scroll down a little, tap a result | A screen shows that Employee's full name and "Details coming soon" | pass |
| 2.8 | Press back | Same search text and same scroll position as before | pass |
| 2.9 | Tap the ✕ in the search box | Box empties, full list returns | pass |
| 2.10 | Paste a long nonsense text (e.g. 200 letters) | "No employee found for “…”", no crash | pass |
| 2.11 | Type spaces only | Full list stays | pass |

### Visual pass (MASTER.md and pages/search.md)

| # | Check | Result |
|---|---|---|
| V.1 | Colors: navy text and border on the search box, light gray-blue background, white rows, gray dividers | pass |
| V.2 | Font: rounded, very readable letters (Atkinson Hyperlegible), not the phone's default font | pass |
| V.3 | Rows are easy to tap, nothing cut off, long names wrap to a second line | pass |
| V.4 | Android Settings → Display size → largest, reopen: still readable, nothing overlaps (≈360dp check) | pass |

## Automated suite

```
Test Suites: 6 passed, 6 total
Tests:       39 passed, 39 total
```

Test scope: as planned, except:
- Seed parsing reads fixed columns (JO: C/D/E = first/middle/last; Permanent/Casual: C/D/E = last/first/middle). Dropping empty cells, as planned, wasn't needed.
- Suspect-name check covers last and first name only, because middle initials are one letter by design.
- Search: punctuation and accent-stripping steps were removed as redundant (mutation checks showed no behavior change). A per-Employee cache was added back after the speed test measured 5.9 ms per search under load.
- Device speed (US-2, 100 ms) is judged by eye in line 2.2.

Regression E2E: none, no DONE phases. System E2E: none (CW-1 is Phase 1).

## Reviews (step 10)

`/ponytail-review`, `/code-review` (medium), `/security-review`. The owner approved fixing findings 1–11 and 13. Each fix got a failing test first:

| Fix | Test |
|---|---|
| Roster read failure reaches Retry (was an endless spinner) | `tests/layout.test.tsx` a failed roster read shows the error screen, and Retry loads the roster |
| Empty seed sets no "seeded" flag | `tests/db.test.ts` an empty seed loads nothing and does not block a later seed |
| Fresh clone: `npm install` creates an empty seed when missing | manual: removed the seed, ran `prepare`, typecheck passed, an existing seed kept 412 rows |
| Numbered row with no names reported, not imported | `tests/seed/parse.test.ts` a numbered row with no names is reported, not imported |
| Parser stops at the color legend | `tests/seed/parse.test.ts` the legend rows are not imported or reported |
| Name stored as a link is read | `tests/seed/parse.test.ts` a name stored as a link is still read |
| Overlapping matches highlighted fully | `tests/search-screen.test.tsx` overlapping matches are highlighted to the end of both words |
| `İ` keeps highlight positions (already correct, guard added) | `tests/search.test.ts` a character that lowercases to two characters does not shift the highlight |
| Seed report escapes `|`, reuses `formatName`; `normalize` unexported | typecheck, seed rebuilt (412 Employees, 7 rows to check, unchanged) |
| Security: dev server serves the roster to its network | docs: `--tunnel` advice removed, trusted-network rule in `e2e-testing/SKILL.md` and `AGENTS.md` |

Kept: Casual requires theme 4 with tint 0.4, as spec.md Assumptions already states.

Reruns after fixes: full suite 39/39 passed twice, typecheck clean. The search screen's look is unchanged, so no new phone check.

## Spec coverage

| Condition | Proven by |
|---|---|
| US-1 seed report with counts, Needs Review, suspect names | `scripts/seed/build.ts` output, approved by the owner 2026-12-10 |
| US-1 app built only from the approved report | manual gate (Task 3), owner approval |
| US-1 first launch holds exactly the report's Employees | `db.test.ts` seeds the roster on first launch; checklist 1.2 |
| US-1 office mapping | `names.test.ts` source headers map to the approved Offices; `parse.test.ts` imports every Employee under its Office |
| US-1 status by fill, Head → Needs Review | `parse.test.ts` Employment Status comes from the row color; Head of Office rows are marked and need review |
| US-1 suffix moved | `names.test.ts` a suffix at the end of a name…; `parse.test.ts` a suffix written in the last name… |
| US-1 names trimmed, uppercase | `names.test.ts` names are trimmed, uppercase, with single spaces |
| US-1 rejects: second seed | `db.test.ts` never seeds twice; does not re-seed after every Employee is deleted; checklist 1.3 |
| US-1 rejects: row silently dropped | `parse.test.ts` unknown header / no name / unknown color reported |
| US-1 rejects: ID No. stored | `parse.test.ts` never stores the ID No. |
| US-2 opens focused | `search-screen.test.tsx` the search box is focused on open; checklist 2.1 |
| US-2 empty box lists all A–Z | `search-screen.test.tsx` lists every Employee A–Z…; `search.test.ts` an empty or blank search… |
| US-2 word order, case, ñ | `search.test.ts` words match any part…; ñ matches n…; checklist 2.4, 2.5 |
| US-2 row shows name, Office · Status, Head tag | `search-screen.test.tsx` lists every Employee…; a Head of Office shows the Head tag; checklist 2.3, 2.6 |
| US-2 highlight | `search.test.ts` matched characters are reported as ranges…; checklist 2.3 |
| US-2 100 ms per keystroke | `search.test.ts` speed (Node); checklist 2.2 (device) |
| US-2 ✕ clears | `search-screen.test.tsx` clear search…; checklist 2.9 |
| US-2 open result, back keeps query and scroll | checklist 2.7, 2.8 |
| US-2 no-results message | `search-screen.test.tsx` no match shows the no-results message; checklist 2.10 |
| US-2 matches design at 412dp and 360dp | checklist V.1–V.4, owner approved |
| US-2 rejects: Enter needed | `search-screen.test.tsx` typing narrows the list without pressing Enter |
| US-2 rejects: spaces-only filters | `search.test.ts` an empty or blank search…; checklist 2.11 |

Spec deviation, recorded for the owner: US-2 says "Add employee" shows on no-results. Phase 0 leaves it out by roadmap (Phase 3 owns adding).
