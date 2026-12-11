# Phase 3b — Set the Head of Office: test results

Branch `phase-3b-set-head-of-office`. Driver: Jest (jest-expo, React Native Testing Library, expo-router/testing-library, real SQLite through node:sqlite) plus a manual checklist in Expo Go on the owner's phone (see `.claude/skills/e2e-testing/SKILL.md`).

## Phone checklist

Run 2026-12-11 by the owner in Expo Go (SDK 58) on their Android phone. Result: **all lines pass, GSO restored, screens approved.**

Run with `npx expo start` on a trusted Wi-Fi, open in Expo Go. If an old screen shows, close Expo Go fully and rescan. This phase changes real Heads of Office, so the checklist uses GSO and restores it at the end. Answer each line pass or fail.

### First: write down GSO's Heads

| # | Do | Expect | Result |
|---|---|---|---|
| 0.1 | Offices tab → GSO row. Write down every name after `Head:` | It includes `ZZTEST US6, ALPHA` (from Phase 3a) and the real Head(s) | pass |

### US-10 Set the Head of Office

| # | Do | Expect | Result |
|---|---|---|---|
| 10.1 | Tap GSO | Under `General Services Office`, an outlined `Change Head of Office` button, then the list with the Heads first | pass |
| 10.2 | Tap `Change Head of Office` | Sheet `Head of Office` listing only GSO's Employees, A–Z, each with their Employment Status. Scroll: no one from another Office | pass |
| 10.3 | Tap `ZZTEST US6, BRAVO`, then Cancel | Question `Make ZZTEST US6, BRAVO Head of GSO?` with Cancel and Confirm. After Cancel nothing changes: same Heads, no toast | pass |
| 10.4 | Open the sheet again, tap `ZZTEST US6, BRAVO`, then press the phone's back button | The question closes, nothing changes | pass |
| 10.5 | Open the sheet again, tap `ZZTEST US6, BRAVO`, Confirm | Toast `Head of Office updated`. `ZZTEST US6, BRAVO` is first with the `Head` tag, and no one else has the tag | pass |
| 10.6 | Tap `ZZTEST US6, BRAVO` | Detail shows `Head of GSO`, Employment Status still `Job Order` | pass |
| 10.7 | Back twice to the Offices tab | GSO row reads `Head: ZZTEST US6, BRAVO` | pass |
| 10.8 | Search `zztest` and open `ZZTEST US6, ALPHA` | No Head tag. Still in the roster, still Permanent | pass |
| 10.9 | Offices → MO (no Head of Office) | The button reads `Set Head of Office`. Tap it, then Close. Nothing changes | pass |

### Restore GSO (do this even if a line failed)

| # | Do | Expect | Result |
|---|---|---|---|
| R.1 | GSO → `Change Head of Office` → the first real Head from 0.1 → Confirm | That person is GSO's only Head. Both ZZTEST Employees have no Head tag | pass |
| R.2 | Only if 0.1 listed 2 or more real Heads: open each other one → Edit → turn on Head of Office → Save | The GSO row's `Head:` line matches 0.1 without the ZZTEST name | pass |

### Regression (Phase 1, the Office list and detail screens changed)

| # | Do | Expect | Result |
|---|---|---|---|
| P.1 | Phase 1 lines 4.6–4.8 and 3.1, 3.3 | All pass as before, with the new button at the top of the Office list | pass |

### Visual pass (MASTER.md)

| # | Do | Expect | Result |
|---|---|---|---|
| V.1 | GSO list with the button, the Head of Office sheet, the question | Navy and blue on white, Atkinson Hyperlegible font, the button looks like the Edit button on the detail screen and is easy to tap | pass |
| V.2 | Android Settings → Display size → largest, reopen GSO and the sheet | Still readable, nothing overlaps or is cut off (≈360dp check) | pass |

ZZTEST left on the phone after this checklist: `ZZTEST US6, ALPHA` (GSO, Permanent) and `ZZTEST US6, BRAVO` (GSO, Job Order), neither a Head of Office. Phase 4 deletes them first.

## Automated suite

`npx jest`, 2026-12-11, after all review fixes:

```
Test Suites: 15 passed, 15 total
Tests:       127 passed, 127 total
```

`npm run typecheck`: clean. Mutation checks, each turned a test red:
- Dropping `WHERE office = ?` turned the db test red, because CHARLIE lost the Head mark in GSO.
- Dropping the double-tap ref turned the double-tap test red.
- Filtering the picker by `isHead` instead of the Office turned 5 screen tests red.
- Showing the toast before the write turned the failed-save tests red.
- The stale-list fix test failed before its fix ("resolved instead of rejected").

## Test scope

As planned. Regression: Phase 1 US-4 and US-3 rerun on the phone (P.1, pass). Phase 0, 2 and 3a were not rerun: they share no changed files, only the roster they read. Full E2E run: no, because the diff changes no schema, dependency or shared function, and Part two is not complete. `tests/office-screen.test.tsx` now stubs `useSQLiteContext`, because those tests only read and the writes are tested against real SQLite in `tests/set-head.test.tsx`.

## Reviews

| Pass | Result |
|---|---|
| Whole-branch review (fresh reviewer, opus) | Ready to merge: 0 Critical, 0 Important. 2 minors. (1) Choosing an Employee who has already left the Office cleared its Heads and still showed success. Fixed after `/ponytail-review` raised it too. (2) The error text stays until the next successful save. Deferred |
| `/ponytail-review` | (1) Same as the reviewer's minor 1. Fixed test-first in `b903a5e`: `setHead` changes nothing unless the Employee is still in that Office, and it throws so the screen shows "Couldn't save. Try again." (2) Nice to have: the outlined button style is copied on the detail screen and the Office screen. Kept: merge when a third copy appears |
| `/code-review` | 6 nits, none fixed. The dismiss half of the Cancel test checks nothing today, because no `onDismiss` is wired. A stale-list failure doesn't reload the list, so a retry fails again until the owner leaves the screen. Errors are not logged. A failed reload after a successful write still shows the toast (the 3a convention). The confirm may not appear on iOS (the app is Android only). Two Employees with the same name in one Office read the same to a screen reader |
| `/security-review` | No findings. `setHead` uses `?` parameters only. The `office` route param is used only as a bound value and as plain text. Nothing new is logged |
| UI review | MASTER.md tokens only. The button copies the Edit button. Phone visual pass V.1–V.2 |

## Spec coverage

| Condition | Test |
|---|---|
| US-10 "Set Head of Office" or "Change Head of Office" button at the top | `tests/set-head.test.tsx` "an Office with a Head of Office offers Change Head of Office, one without offers Set Head of Office", checklist 10.1, 10.9 |
| US-10 lists only that Office's Employees, A–Z | "the Head of Office list holds only that Office's Employees, A–Z", checklist 10.2 |
| US-10 asks "Make <FULL NAME> Head of <Office>?" with Confirm and Cancel | "Confirm makes the chosen Employee the only Head of Office everywhere" (alert title), checklist 10.3 |
| US-10 Confirm marks the chosen Employee, removes the previous Head, toast, every screen updates | the same test (Office list, Offices row, database), `tests/db.test.ts` "setting the Head of Office marks only the chosen Employee of that Office", "choosing the current Head of Office again keeps them as Head", checklist 10.5–10.8 |
| US-10 Employment Status unchanged | the Confirm test and the db test (GOLF stays Casual), checklist 10.6 |
| US-10 a failed save shows the error and changes nothing | "a failed save shows the error and keeps the old Head of Office", `tests/db.test.ts` "setting a Head of Office with an Employee from another Office changes nothing and fails" |
| US-10 rejects: Cancel changes anything | "Cancel, or closing the question, changes nothing", checklist 10.3, 10.4 |
| US-10 rejects: a double tap saves twice or errors | "a double tap on Confirm saves once without an error" |
| US-10 rejects: an Employee from another Office can be chosen | the A–Z list test (no CHARLIE), the stale-list db test, checklist 10.2 |
