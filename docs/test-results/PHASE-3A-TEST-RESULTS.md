# Phase 3a — Add and edit Employees: test results

Branch `phase-3a-add-and-edit`. Driver: Jest (jest-expo, React Native Testing Library, expo-router/testing-library, real SQLite through node:sqlite) plus a manual checklist in Expo Go on the owner's phone (see `.claude/skills/e2e-testing/SKILL.md`).

## Phone checklist

Run 2026-12-11 by the owner in Expo Go (SDK 58) on their Android phone, including the full E2E rerun. Result: **all lines pass, screens approved.**

Run with `npx expo start` on a trusted Wi-Fi, open in Expo Go. If an old screen shows, close Expo Go fully and rescan. This phase writes to the phone's roster. Test Employees are named `ZZTEST …` and stay until Phase 4's checklist deletes them (owner decision 2026-12-10). No test Office is created, because Offices can't be deleted. Answer each line pass or fail.

### First: full E2E rerun (this phase adds a table), before any ZZTEST Employee exists

| # | Do | Expect | Result |
|---|---|---|---|
| F.1 | Close Expo Go fully, open the app (first launch on this build adds the new table) | Search opens as before, no error screen, 412 Employees | pass |
| F.2 | Phase 0 lines 2.1–2.11, Phase 1 lines 4.1–V.3 and C.1, Phase 2 lines 5.1–V.2 | All pass as before, with two changes: Search and Offices now show a blue "+" bottom-right, and the detail screen has an Edit button | pass |

### US-6 Add an Employee

| # | Do | Expect | Result |
|---|---|---|---|
| 6.1 | On Search, scroll to the bottom of the list | The "+" never covers the last row | pass |
| 6.2 | Tap "+" | `Add employee` screen: Last name *, First name *, Middle name, Suffix, Office *, Employment Status *, Head of Office switch, Save | pass |
| 6.3 | Tap Save with everything empty | Under each starred field: `Enter a last name`, `Enter a first name`, `Choose an Office`, `Choose an Employment Status` | pass |
| 6.4 | Type Last name `zztest us6`, First name `alpha`. Office → GSO. Employment Status → the sheet lists exactly Permanent, Casual, Co-terminous, Job Order, Contract of Service, Needs Review → pick Casual. Save | Save shows `Saving…`, then the toast `Employee added`, and you're back on Search | pass |
| 6.5 | Search `zztest` | `ZZTEST US6, ALPHA` with `GSO · Casual` | pass |
| 6.6 | Dashboard, then Offices | Dashboard total 413, Casual 35. GSO shows 62 Employees | pass |
| 6.7 | Tap "+" again, enter the same name `zztest us6` / `alpha`, Office GSO, status Casual, Save | `Possible duplicate`: `ZZTEST US6, ALPHA already works in GSO.` Tap Cancel: still on the form with your text. Dashboard stays 413 | pass |
| 6.8 | On that form, tap Office → Add new Office. Type `m.o.` → Add Office, then `mo` → Add Office | `Use letters and numbers only`, then `MO already exists`. Close the sheet without adding | pass |
| 6.9 | Change First name to `bravo`, status Job Order, then double-tap Save quickly | One toast, one new Employee (search `zztest` shows 2), no error | pass |
| 6.10 | Search `zzzqqq` | `No employee found for “zzzqqq”` and an `Add employee` button that opens the form. Leave with back | pass |

### US-7 Edit an Employee

| # | Do | Expect | Result |
|---|---|---|---|
| 7.1 | Open `ZZTEST US6, ALPHA` → Edit | `Edit employee` with every field filled: ZZTEST US6, ALPHA, `GSO · General Services Office`, Casual | pass |
| 7.2 | Change First name to `charlie`, then swipe or press back | `Discard changes?`. Cancel stays on the form with `charlie`. Back again → Discard → the detail still shows ALPHA | pass |
| 7.3 | Edit → change Employment Status to Permanent → Save | Toast `Changes saved`, the detail shows Permanent. Dashboard: Permanent 112, Casual 34 | pass |
| 7.4 | Edit → Save without changing anything | `Changes saved`, no duplicate warning | pass |
| 7.5 | Edit → turn Head of Office on → Save | Detail shows `Head of GSO`. Offices: GSO's Head line now lists two names | pass |
| 7.6 | Edit → change Office to MO | The switch turns off and `Head of Office removed: moved to another Office` shows. Press back → Discard (nothing saved) | pass |
| 7.7 | Close Expo Go fully and reopen | Both ZZTEST Employees are still there with the saved values (Permanent, Head of GSO) | pass |

### Visual pass (MASTER.md)

| # | Do | Expect | Result |
|---|---|---|---|
| V.1 | Add and Edit forms, the Office and Employment Status sheets, the "+" button, the Edit button | Navy and blue on white, Atkinson Hyperlegible font, labels above fields, errors in red under the field, the focused field gets a dark border, buttons easy to tap | pass |
| V.2 | Type in Last name with the keyboard open | The field stays visible above the keyboard, and Save can be reached by scrolling | pass |
| V.3 | Android Settings → Display size → largest, reopen the form and the Office sheet | Still readable, nothing overlaps or is cut off (≈360dp check) | pass |

ZZTEST left on the phone after this checklist: `ZZTEST US6, ALPHA` (GSO, Permanent, Head of Office) and `ZZTEST US6, BRAVO` (GSO, Job Order). Phase 4 deletes them first.

## Automated suite

`npx jest`, 2026-12-11, after all review fixes:

```
Test Suites: 14 passed, 14 total
Tests:       118 passed, 118 total
```

`npm run typecheck`: clean. Every fix after the checklist was written test-first, and each new test went red before its fix: Head mark kept on return (2 tests), no Discard mid-save, `<abbr> already exists` after a failed reload. Mutation note: "a double tap on Add Office" passed before its guard because the second insert failed silently after the sheet closed. It is kept as a regression test.

## Test scope

As planned. The schema change (new `offices` table) triggered the full E2E run: every Phase 0, 1 and 2 line was rerun on the phone (F.1, F.2, pass). CW-1 was rerun in Jest (`tests/layout.test.tsx`). No new system spec: CW-2 ends with US-8 (Phase 4).

## Reviews

| Pass | Result |
|---|---|
| Whole-branch review (fresh reviewer, opus) | With fixes: 0 Critical, 2 Important, both fixed in `c8700ec`. A failed reload after a successful write was reported as a failed save, so a retry saved twice. The same applied to Add Office, which also had no double-tap guard. 2 minors deferred: the failed-edit path has no dedicated test (the add path covers the shared code), and back during `Saving…` (fixed later, see `/code-review`) |
| `/ponytail-review` | (1) Choosing the original Office again left a Head unmarked. Fixed test-first in `0ad6e4e`. (2) Nice-to-have: `offices.tsx` was reformatted to double quotes. Not fixed: owner chose to fix 1 only |
| `/code-review` | (1) Fix 1 was incomplete: a Head switched back on in another Office still lost the mark on return. (2) Discard during `Saving…` closed the form, but the write still landed. (3) After a failed reload, re-adding the same Office showed "Couldn't save" on every retry. All 3 were fixed test-first in `203f6fd`. Back is now ignored mid-save, and the error reads `<abbr> already exists`. Not fixed: overlapping reloads (Save is behind the Office sheet, so this can't happen), field errors stay until the next Save (nit), and the same `offices.tsx` formatting |
| `/security-review` | No findings. All new SQL uses `?` parameters. Office abbreviations are limited to `A-Z0-9`, so routes and `officeNames` keys are safe. The edit id is only a lookup key. No new logging, secrets or dynamic code |
| UI review | MASTER.md tokens only (adds `color.overlay`). Phone visual pass V.1–V.3 |

## Spec coverage

| Condition | Test |
|---|---|
| US-6 "+" on Search and Offices and no-results "Add employee" open the form | "the + button on Search opens the add form", "the + button on Offices…", "no results offers Add employee", checklist 6.2, 6.10 |
| US-6 fields with visible labels | checklist 6.2, V.1 |
| US-6 required fields, error under each | "saving without the required fields shows an error under each", `employeeForm.test.ts` "each missing required field…", "a name of spaces only counts as missing", checklist 6.3 |
| US-6 Office picker lists empty Offices, adds a new Office with optional full name | "the Office picker lists empty Offices and can add a new Office with a full name", "an added Office stays in the picker with no Employees", `db.test.ts` "an added Office is listed and survives with no Employees", "migrating again keeps added Offices" |
| US-6 Head switch marks only this Employee | `db.test.ts` "editing an Employee changes only that Employee", checklist 7.5 |
| US-6 names saved in uppercase | "a new Employee is saved in uppercase…", `employeeForm.test.ts` "names are saved in uppercase with single spaces", checklist 6.5 |
| US-6 duplicate warning, Save anyway or Cancel | "a possible duplicate asks before saving, and Cancel saves nothing", "Save anyway saves the possible duplicate once", `employeeForm.test.ts` duplicate tests, checklist 6.7 |
| US-6 saving state, double-tap guard, "Employee added", shows everywhere at once | "a double tap on Save writes one Employee", "a new Employee is saved … appears in search, Offices and Dashboard", "a saved Employee is not reported as failed when reloading the roster fails", checklist 6.4–6.6, 6.9 |
| US-6 failed save keeps the form | "a failed save keeps the form and shows the error" |
| US-6 MASTER.md at 360dp and 412dp | checklist V.1–V.3 |
| US-6 rejects duplicate Office, bad abbreviation | "a new Office that already exists is refused", `employeeForm.test.ts` "a new Office abbreviation is checked", "a saved Office is chosen even when reloading the roster fails", checklist 6.8 |
| US-6 rejects status outside the fixed list | "Employment Status offers only the six fixed values", `db.test.ts` "an Employment Status outside the fixed list is refused" |
| US-7 Edit opens the filled form | "Edit opens the form filled with the current values", checklist 7.1 |
| US-7 same validation, warning, guard, errors | "editing into another Employee's name and Office warns", shared code with US-6 tests, checklist 7.4 |
| US-7 "Changes saved", detail and other screens update | "saving edits shows Changes saved and the detail screen shows the new values", `db.test.ts` "editing an Employee changes only that Employee", checklist 7.3, 7.7 |
| US-7 Discard changes? on leave, Cancel stays | "leaving with unsaved changes asks Discard changes?, and Cancel stays", "Discard leaves without saving", "leaving the form unchanged does not ask", "leaving after saving does not ask", "going back while saving does not offer Discard…", checklist 7.2 |
| US-7 moving a Head turns the switch off with a note, switch can go back on | "moving a Head of Office to another Office turns the switch off with a note", "choosing the original Office again…", "a Head of Office switched back on elsewhere…", checklist 7.6 |
| US-7 rejects warning against itself | "saving an Employee unchanged does not warn about themselves", `employeeForm.test.ts` "an Employee being edited is not a duplicate of themselves", checklist 7.4 |
