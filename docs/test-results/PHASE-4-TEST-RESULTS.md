# Phase 4 — Delete Employees: test results

Branch `phase-4-delete`. Driver: Jest (jest-expo, React Native Testing Library, expo-router/testing-library, real SQLite through node:sqlite) plus a manual checklist in Expo Go on the owner's phone (see `.claude/skills/e2e-testing/SKILL.md`).

## Phone checklist

Run 2026-12-11 by the owner in Expo Go (SDK 58) on their Android phone. Result: **all lines pass, no ZZTEST Employee left, screens approved.**

Run with `npx expo start` on a trusted Wi-Fi, open in Expo Go. If an old screen shows, close Expo Go fully and rescan. Delete is permanent. This checklist deletes only `ZZTEST` Employees. The real Head in 8.4 is only read, then Cancel. Answer each line pass or fail.

### US-8 Delete an Employee

| # | Do | Expect | Result |
|---|---|---|---|
| 8.1 | Dashboard: write down the total | It's the number you know, 2 more than the real roster because of the ZZTEST Employees | pass |
| 8.2 | Search `zztest`, open `ZZTEST US6, ALPHA` | Under Edit, a red outlined `Delete` button with a trash icon | pass |
| 8.3 | Tap Delete | Question `Delete ZZTEST US6, ALPHA? This permanently removes them from the app.` with Cancel and Delete. Tap Cancel: still on the detail, nothing changed. Tap Delete again, then press the phone's back button: the question closes, nothing changed | pass |
| 8.4 | Open a real Employee who is their Office's **only** Head of Office (for example the HRMO Head from Phase 1), tap Delete | The question ends with `<Office> will have no Head of Office.` Tap **Cancel**. Nothing changes | pass |
| 8.5 | Back to `ZZTEST US6, ALPHA` → Delete → Delete | Toast `Employee deleted`, you're back on the Search list, and `ZZTEST US6, ALPHA` is gone from it | pass |
| 8.6 | Open `ZZTEST US6, BRAVO` → Delete → double-tap Delete quickly | One toast, no error, back on Search. Search `zztest` finds nothing | pass |
| 8.7 | Dashboard, then Offices → GSO | The total is 8.1 minus 2. GSO's count is 2 lower, and its Head line is as before | pass |

### CW-2 Maintain the roster (add → search → edit → dashboard → delete)

| # | Do | Expect | Result |
|---|---|---|---|
| C.1 | `+` → Last name `zztest cw2`, First name `alpha`, Office GSO, status Casual → Save | Toast `Employee added` | pass |
| C.2 | Search `zztest`, open `ZZTEST CW2, ALPHA` | `GSO`, `Casual` | pass |
| C.3 | Edit → Employment Status Permanent → Save | Toast `Changes saved`, the detail shows Permanent | pass |
| C.4 | Dashboard | The total is 1 more than 8.7. Permanent is 1 more than before C.1 | pass |
| C.5 | Search `zztest` → open it → Delete → Delete | Toast `Employee deleted`. Search `zztest` finds nothing. The Dashboard total equals 8.7 | pass |

### Regression (Phase 1 detail screen, Phase 3a Edit on the same screen)

| # | Do | Expect | Result |
|---|---|---|---|
| P.1 | Phase 1 lines 3.1, 3.3 and C.1 | All pass as before, with Delete under Edit | pass |
| P.2 | Open any Employee → Edit → back | The form opens filled in and closes without changes | pass |

### Visual pass (MASTER.md)

| # | Do | Expect | Result |
|---|---|---|---|
| V.1 | Detail screen with Edit and Delete, the delete question | Delete is red and outlined, clearly different from Edit, and easy to tap. Atkinson Hyperlegible font | pass |
| V.2 | Android Settings → Display size → largest, reopen a detail screen | Both buttons readable, nothing overlaps or is cut off (≈360dp check) | pass |

After this checklist no `ZZTEST` Employee is left on the phone.

## Automated suite

`npx jest`, 2026-12-11, after all review fixes:

```
Test Suites: 18 passed, 18 total
Tests:       138 passed, 138 total
```

`npm run typecheck`: clean. Mutation checks, each turned a test red:
- Removing the `changes` check in `deleteEmployee` turned the stale-id db test red.
- Dropping the double-tap ref turned the double-tap test red.
- Always adding the no-Head sentence turned 2 tests red.
- Showing the toast before the write turned 2 tests red.
- Reloading before going back turned the call-order assertion red.
- Skipping the reload after delete turned CW-2 red at its delete step.
- The stale-delete screen test failed before its fix.

## Test scope

As planned. Regression: Phase 1 US-3 lines rerun on the phone (P.1), and Phase 3a Edit on the same screen (P.2), both pass. CW-1 was rerun in Jest (`tests/layout.test.tsx`). CW-2 runs in Jest (`tests/cw-2.test.tsx`) and on the phone (C.1–C.5). Phase 0, 2 and 3b were not rerun: they share no changed files. Full E2E run: no, because the diff changes no schema, dependency or shared function, and Part two is not complete (Phase 5).

Test helper: `tests/helpers/native.ts` (mock factories) and `tests/helpers/app.tsx` (fresh database, dialog and toast spies, `answer`, `openApp`) replace the setup copied in Phases 3a and 3b. The suite count was unchanged by the move (127). `tests/employee-screen.test.tsx` and `tests/dashboard-screen.test.tsx` stub `useSQLiteContext`, because they only read.

## Reviews

| Pass | Result |
|---|---|
| Whole-branch review (fresh reviewer, opus) | Ready to merge with one fix. Important: nothing tested that Delete leaves the screen before the reload. Fixed in `3120c0d` with a call-order assertion (red under the swapped order). 3 minors deferred: `router.back()` is queued, so a flash of "Employee not found" is possible but unlikely (none seen on the phone); a deep link with no history can't go back after Delete (no deep-link entry exists); a stale id kept failing (fixed below) |
| `/ponytail-review` | Looks good. Ship |
| `/code-review` | (1) Important: the whole question is the Alert title, which Android may cut at 2 lines. Not fixed: on the owner's phone the full only-Head question showed in full (8.4, V.1), so it stays as the spec words it. (2) A delete of an Employee already gone failed on every retry. Fixed test-first in this branch: a failed delete reloads the list, so the screen shows "Employee not found". (3) Pre-existing: a failed reload after any write still shows the success toast (the 3a convention). (4) Nit: the error text stays after a later Cancel. (5) Nit: the deep-link case, as above |
| `/security-review` | No findings. `DELETE … WHERE id = ?` is parameterized. The route `id` only looks up a loaded row, and the deleted id comes from that row. Delete runs only from the confirm's Delete button. Nothing new is logged |
| UI review | MASTER.md tokens only (`color.destructive` outline). Phone visual pass V.1–V.2 |

## Spec coverage

| Condition | Test |
|---|---|
| US-8 the question "Delete <FULL NAME>? This permanently removes them from the app." with Delete and Cancel | `tests/delete.test.tsx` "Delete asks with the full name, and Delete removes the Employee everywhere", checklist 8.3 |
| US-8 Delete removes, "Employee deleted", returns to the previous list, Search, Offices and Dashboard update | the same test (Search, Dashboard, database, call order), `tests/db.test.ts` "deleting an Employee removes only that Employee", `tests/cw-2.test.tsx`, checklist 8.5–8.7 |
| US-8 an Office left with 0 Employees leaves the Offices list but stays in the picker | "an Office left with no Employees leaves the Offices list but stays in the Office picker" |
| US-8 the only-Head sentence | "deleting the only Head of Office says the Office will have no Head of Office", "deleting one of two Heads of Office does not warn about the Office", checklist 8.4 |
| US-8 a failed delete shows "Couldn't delete. Try again." and changes nothing | "a failed delete shows the error and changes nothing", `tests/db.test.ts` "deleting an Employee who is already gone changes nothing and fails", "deleting an Employee who is already gone reloads the list…" |
| US-8 rejects: Cancel changes anything | "Cancel, or closing the question, changes nothing", checklist 8.3 |
| US-8 rejects: a double tap deletes twice or errors | "a double tap on Delete deletes once without an error", checklist 8.6 |
| CW-2 add → search → edit → dashboard → delete | `tests/cw-2.test.tsx` "CW-2: an Employee is added, found, edited, counted and deleted", checklist C.1–C.5 |
