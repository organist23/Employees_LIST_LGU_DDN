# Phase 4 — Delete Employees Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Change note (approved 2026-12-11, commit `b383deb`):** US-8 gains two conditions. A failed delete shows "Couldn't delete. Try again." and changes nothing. When the Employee is their Office's only Head of Office, the question adds "<Office> will have no Head of Office." CW-2 is tested as one chained Jest test plus one block of the phone checklist that adds and deletes `ZZTEST CW2`. The checklist first deletes `ZZTEST US6, ALPHA` and `ZZTEST US6, BRAVO`.

**Goal:** The owner can permanently delete an Employee from the detail screen, and every screen shows it at once.

**Architecture:** A new `deleteEmployee` in `src/db.ts` runs one parameterized `DELETE` and throws when no row changed, the same stale-list rule as `setHead`. The detail screen gets a destructive Delete button under Edit. It shows a native confirm, guards double taps with a ref, deletes, goes back, then refreshes and shows a toast. A third full-app test file now exists, so the native-boundary test setup copied in Phases 3a and 3b moves into one helper, as their `shortcut:` comment says.

**Tech Stack:** Expo SDK 58, expo-sqlite, expo-router, React Native `Alert` and `ToastAndroid`. No new dependencies.

**Spec:** `spec.md` US-8, CW-2. Design: `design-system/lgu-employee-inventory/MASTER.md`.

## Global Constraints

- Copy, verbatim:
  - "Delete" and "Cancel"
  - "Delete <FULL NAME>? This permanently removes them from the app."
  - " <Office> will have no Head of Office." This is appended only when they are the Office's only Head, with `<Office>` as the abbreviation.
  - "Employee deleted" and "Couldn't delete. Try again."
- `<FULL NAME>` is `formatName(e)`.
- Delete is destructive. The button uses `color.destructive` and is outlined like Edit, so it never looks like a primary action. Tokens only, and 48dp touch targets.
- Never commit real employee names.

## Review Focus

1. Deleting the last Employee of an Office: the Office leaves the Offices list but stays in the Add form's Office picker. This is covered by a Task 3 test.
2. Deleting one of two Heads of Office: the question has no "no Head of Office" sentence. This is covered by a Task 3 test.
3. Dismissing the question with back or a tap outside changes nothing. This is covered by the Task 3 Cancel test.
4. After the delete the detail screen must not flash "Employee not found" or stay open. It goes back before the roster reloads. This is covered by the Task 3 happy-path test, which checks that the previous list is showing.
5. A stale id, such as an Employee already deleted, throws instead of reporting "Employee deleted". This is covered by the Task 1 test.

---

### Task 1: `deleteEmployee` write

**Files:** Modify `src/db.ts`. Test `tests/db.test.ts`.

**Interfaces:** Produces `deleteEmployee(db: Db, id: number): Promise<void>`. It throws when no row was deleted.

- [ ] **Step 1: Write the failing tests.**
  - `'deleting an Employee removes only that Employee'`: seed `three`, delete one, and expect the other two to remain unchanged.
  - `'deleting an Employee who is already gone changes nothing and fails'`: delete the same id twice. The second call rejects, and 2 Employees remain.
- [ ] **Step 2: Run** `npx jest tests/db.test.ts -t "deleting"`. Expected: FAIL, `deleteEmployee` is not exported.
- [ ] **Step 3: Implement** `DELETE FROM employees WHERE id = ?` and throw when `changes === 0`.
- [ ] **Step 4: Run** it again. Expected: PASS. Mutation check: remove the `changes` check and confirm the second test goes red.
- [ ] **Step 5: Commit** `feat: delete an Employee`.

### Task 2: One helper for full-app tests

**Files:**
- Create `tests/helpers/app.tsx`.
- Modify `tests/employee-form.test.tsx` and `tests/set-head.test.tsx`, which drop their copied setup.

**Interfaces:** Produces these exports from `tests/helpers/app.tsx`:
- `native: { db: Db }`, the database the mocks hand out.
- `sqliteMock()`, the factory for `jest.mock('expo-sqlite', () => require('./helpers/app').sqliteMock())`.
- `fontsMock()`.
- `seedRow(lastName, office, extra?)`.
- `spyNative()`, which installs the `Alert` and `ToastAndroid` spies, called in `beforeEach`. It returns `{ toast, alert }`.
- `dialog()`, which returns the last open dialog `{ buttons, onDismiss }`.
- `answer(text)`.
- `openApp(url = '/')`, which renders the real `RootLayout` with `screens`.

- [ ] **Step 1: Move** the setup into the helper without changing behavior. Each test file keeps only its two `jest.mock` lines, which call the helper factories, plus its own seed and its own `open…` helpers.
- [ ] **Step 2: Run** `npx jest`. Expected: PASS, 127 tests, the same count as before. No new test is needed, because this is a pure move and the existing tests are its check.
- [ ] **Step 3: Commit** `test: one helper for full-app tests`.

### Task 3: Delete on the detail screen

**Files:**
- Modify `src/app/employee/[id].tsx`.
- Modify `tests/employee-screen.test.tsx`, which stubs `useSQLiteContext` like `tests/office-screen.test.tsx` because those tests only read.
- Test: create `tests/delete.test.tsx`, which uses the Task 2 helper with real SQLite.

**UI:**
- Under Edit, add an outlined button with a 2px `color.destructive` border, `trash-outline` icon and `color.destructive` bold text reading "Delete".
- Pressing it calls `Alert.alert(question, undefined, [Cancel (style cancel), Delete (style destructive)], { cancelable: true })`.
- The question appends the no-Head sentence when `employee.isHead` and no other Employee of `employee.office` is a Head.
- On Delete:
  1. The ref guard runs `deleteEmployee`.
  2. If it fails, show "Couldn't delete. Try again." under the buttons in `color.destructive`, release the guard and stop.
  3. Otherwise `router.back()`, then `await refresh().catch(() => {})`, then `ToastAndroid.show('Employee deleted', SHORT)`.

- [ ] **Step 1: Write the failing tests.** Seed:
  - `MO`: BRAVO
  - `GSO`: CHARLIE (Head) and DELTA
  - `HRMO`: ECHO (Head) and GOLF (Head)

  Each test opens an Employee from Search, as the owner does, so back returns to Search.
  - `'Delete asks with the full name, and Delete removes the Employee everywhere'`:
    - Open DELTA and press Delete. The alert title is `Delete DELTA, ALFA? This permanently removes them from the app.` Answer Delete.
    - The toast shows `Employee deleted` and Search is showing again.
    - Searching `delta` finds nothing.
    - The Dashboard total is 4.
    - The database has 4 Employees.
  - `'deleting the only Head of Office says the Office will have no Head of Office'`: CHARLIE's title ends with ` GSO will have no Head of Office.` Answer Cancel.
  - `'deleting one of two Heads of Office does not warn about the Office'`: ECHO's title has no `will have no Head of Office`.
  - `'Cancel, or closing the question, changes nothing'`: on BRAVO, answer Cancel, then open the question again and call `onDismiss`. 5 Employees remain, no toast shows, and the detail screen is still open.
  - `'an Office left with no Employees leaves the Offices list but stays in the Office picker'`: delete BRAVO. The Offices tab has no `MO` row. Open the Add form, open the Office picker, and `Choose MO` is there.
  - `'a failed delete shows the error and changes nothing'`: `runAsync` rejects once. Answer Delete. The screen shows `Couldn't delete. Try again.`, the detail is still open, 5 Employees remain and no toast shows.
  - `'a double tap on Delete deletes once without an error'`: press Delete twice in one `act`. `runAsync` is called once, the toast shows once and no error shows.
- [ ] **Step 2: Run** `npx jest tests/delete.test.tsx`. Expected: FAIL, there is no Delete button.
- [ ] **Step 3: Implement** as described under UI.
- [ ] **Step 4: Run** the file, then the whole suite. Expected: PASS. Mutation checks:
  - Drop the guard: the double-tap test goes red.
  - Always add the no-Head sentence: the two-Heads test goes red.
  - Toast before the write: the failure test goes red.
- [ ] **Step 5: Commit** `feat: delete an Employee from the detail screen`.

### Task 4: CW-2 system test

**Files:** Test: create `tests/cw-2.test.tsx` with the Task 2 helper.

- [ ] **Step 1: Write** `'CW-2: an Employee is added, found, edited, counted and deleted'` as one test with no shortcuts between steps. Each step uses the UI:
  1. From Search, tap `+`. Enter `zztest cw2` / `alpha`, Office GSO, status Casual. Save. The toast reads `Employee added`.
  2. Search `zztest`. Open `ZZTEST CW2, ALPHA`.
  3. Tap Edit. Change the status to Permanent. Save. The detail shows Permanent.
  4. Go back to Search, then open the Dashboard tab. Permanent shows 1 more than the seed count and Casual shows 0.
  5. Go back to Search, open `ZZTEST CW2, ALPHA` again, then Delete and Delete. Search `zztest` finds nothing, and the Dashboard total equals the seed count.
- [ ] **Step 2: Run** `npx jest tests/cw-2.test.tsx`. Expected: PASS. Every story already exists, so this test is the hand-off check. Mutation check: skip `refresh()` after delete and confirm the test goes red at step 5.
- [ ] **Step 3: Commit** `test: CW-2 maintain the roster`.

---

## Test scope

```
Feature: Phase 4 — Delete Employees, US-8
Seams: US-8 e2e: happy path (Delete → question → Delete → toast, back on the previous list, gone from Search, Offices, Dashboard), the only-Head sentence on a real Head, real native dialog, toast and back dismiss, look at 360dp (catches: native Alert and toast, navigation after delete; misses: failure paths, which can't be forced on the phone) | integration: question text and the two-Head case, Cancel and dismiss, Office leaves the list but stays in the picker, failed delete, double tap, stale id (catches: every rule against real SQLite and the real router; misses: native rendering)
Feature tests: unit for deleteEmployee, integration for the detail screen (tests/delete.test.tsx); phone checklist for US-8
Regression E2E: Phase 1 US-3 (EmployeeDetail in Phase 1 and 3a Shipped as gains Delete): rerun Phase 1 lines 3.1, 3.3 and C.1; Phase 3a US-7 Edit button on the same screen: checklist 7.1-style open of Edit. Phase 0, 2 and 3b share no changed files
System E2E: CW-2 (Jest tests/cw-2.test.tsx and the phone block), CW-1 rerun in Jest (tests/layout.test.tsx)
Full E2E run: no, no schema, dependency or shared-function change, and Part two is not complete (Phase 5 remains)
```

**Phone checklist data safety.** First, delete `ZZTEST US6, ALPHA` and `ZZTEST US6, BRAVO`. They are test Employees, and neither is a Head. The only-Head line is checked by reading the question for a real only Head and pressing **Cancel**, so no real Employee is deleted. The CW-2 block adds `ZZTEST CW2, ALPHA` and deletes it at its end. The checklist ends with Search `zztest` finding nothing.
