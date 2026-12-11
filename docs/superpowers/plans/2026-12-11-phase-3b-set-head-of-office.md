# Phase 3b — Set the Head of Office Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Change note (approved 2026-12-10):** new US-10. From an Office's Employee list, the owner sets or changes who heads the Office. Confirm gives the chosen Employee the Head of Office mark and removes it from the Office's previous Head of Office. Employment Status is unchanged.

**Goal:** On an Office's Employee list, the owner can choose that Office's Head of Office in three taps, and every screen shows the change at once.

**Architecture:** One new write, `setHead` in `src/db.ts`, implemented as one `UPDATE` that marks the chosen Employee and clears every other Employee of that Office. SQLite runs a single statement atomically, so it needs no transaction. The Office screen gets a button at the top of its list that opens the existing `PickerModal` with that Office's Employees. Choosing one opens a native confirm, and Confirm writes, calls `refresh()` and shows a toast. This follows the Phase 3a conventions: refresh only after a successful write, a ref guards double taps, and a failed refresh never reports the write as failed.

**Tech Stack:** Expo SDK 58, expo-sqlite, expo-router, React Native `Alert` and `ToastAndroid`. No new dependencies.

**Spec:** `spec.md` US-10. Design: `design-system/lgu-employee-inventory/MASTER.md`. No page override.

## Global Constraints

- Copy, verbatim: "Set Head of Office", "Change Head of Office", "Make <FULL NAME> Head of <Office>?", "Confirm", "Cancel", "Head of Office updated", "Couldn't save. Try again."
- `<FULL NAME>` is `formatName(e)` (`LAST, FIRST MIDDLE SUFFIX`). `<Office>` is the abbreviation, as in `Head of GSO`.
- Colors and spacing come only from `src/theme.ts` tokens. Touch targets are at least 48dp.
- Never commit real employee names. Test names stay ALFA, BRAVO, ZZTEST and so on.

## Review Focus

1. An Office that already has 2 or more Heads of Office: Confirm leaves exactly one, the chosen Employee. This is covered by the Task 1 test.
2. Choosing the Employee who is already the only Head: Confirm still succeeds and leaves them as Head, with no error. This is covered by a Task 2 test.
3. Dismissing the confirm with back or a tap outside counts as Cancel and changes nothing. The Task 2 Cancel test uses `onDismiss` too.
4. Other Offices' Heads are untouched by a write to this Office. This is covered by the Task 1 test.
5. A failed write keeps the old Head everywhere and shows the error. This is covered by a Task 2 test.

---

### Task 1: `setHead` write

**Files:**
- Modify: `src/db.ts` (append)
- Test: `tests/db.test.ts`

**Interfaces:**
- Produces: `setHead(db: Db, office: string, id: number): Promise<void>`

- [ ] **Step 1: Write the failing test** `'setting the Head of Office marks only the chosen Employee of that Office'`
  - Seed: `HRMO`: BRAVO (Head), DELTA (Head), GOLF (`status: 'Casual'`). `GSO`: CHARLIE (Head).
  - Call `setHead(db, 'HRMO', <GOLF id>)`.
  - Expect HRMO Heads to be exactly `[GOLF]`. CHARLIE is still Head of GSO. GOLF's status is still `Casual`. All 4 Employees are still in the roster.
- [ ] **Step 2: Run** `npx jest tests/db.test.ts -t "setting the Head"`. Expected: FAIL, `setHead` is not exported.
- [ ] **Step 3: Implement** with a single parameterized statement: `UPDATE employees SET is_head = (id = ?) WHERE office = ?`.
- [ ] **Step 4: Run** the same command. Expected: PASS. Mutation check: drop `WHERE office = ?` and confirm the test goes red because CHARLIE loses the mark.
- [ ] **Step 5: Commit** `feat: set the Head of Office of one Office`.

### Task 2: Set or Change Head of Office on the Office screen

**Files:**
- Modify: `src/app/office/[office].tsx`, `src/PickerModal.tsx` (row label `Choose ${item.label}` instead of `item.value`, so a screen reader names the Employee, not an id; Office and status options have label = value, so their tests are unchanged)
- Test: create `tests/set-head.test.tsx`. It uses the real `RootLayout` and real SQLite through `openTestDb`, with the same native-boundary mocks as `tests/employee-form.test.tsx`: expo-sqlite, fonts, `Alert` spy with `answer()`, and `ToastAndroid` spy. Copy that block. Shortcut: the two files share about 30 lines of mock setup. Move them into one helper when a third full-app test file appears.

**Interfaces:**
- Consumes: `setHead` (Task 1), `PickerModal` (`src/PickerModal.tsx`: `options: {value,label,detail?}[]`, `selected`, `onSelect`, `onClose`), `useRefresh`, `useEmployees`, `formatName`.

**UI:**
- The list header holds the full name, then an outlined button at the top. It uses the same look as the Edit button on `src/app/employee/[id].tsx`: 48dp high, 2px `color.primary` border, `font.bold` 16, `color.primary` text and the `person-outline` Ionicon. Its label is "Change Head of Office" when `members.some(e => e.isHead)`, otherwise "Set Head of Office".
- The picker is `PickerModal`, titled "Head of Office". Its options are the Office's Employees A–Z: `employees.filter(e => e.office === office)`, which the roster already orders A–Z. Each option has `value: String(e.id)`, `label: formatName(e)` and `detail: e.status`. `selected` is the current Head's id, or `''` when there are several Heads or none.
- Choosing an option closes the picker and calls `Alert.alert('Make <FULL NAME> Head of <Office>?', undefined, [Cancel, Confirm], { cancelable: true, onDismiss })`. The Cancel button has `style: 'cancel'`.
- Confirm: a ref guard runs `setHead`. On failure the header shows "Couldn't save. Try again." in `color.destructive` and nothing else changes. On success it runs `await refresh().catch(() => {})`, then `ToastAndroid.show('Head of Office updated', SHORT)`, and clears the error.

- [ ] **Step 1: Write the failing tests**, in order. Seed: `HRMO`: BRAVO (Head), DELTA, GOLF (`Casual`). `GSO`: CHARLIE. `MO`: ECHO (no Head).
  - `'an Office with a Head of Office offers Change Head of Office, one without offers Set Head of Office'`: `/office/HRMO` shows "Change Head of Office". `/office/MO` shows "Set Head of Office".
  - `'the Head of Office list holds only that Office's Employees, A–Z'`: on HRMO, tap the button. The options read `Choose BRAVO, ALFA`, `Choose DELTA, ALFA`, `Choose GOLF, ALFA` in that order, and there is no `Choose CHARLIE, ALFA`.
  - `'Confirm makes the chosen Employee the only Head of Office everywhere'`:
    - On HRMO, choose GOLF. The alert title is `Make GOLF, ALFA Head of HRMO?`. Answer Confirm.
    - The toast shows `Head of Office updated`. The Office list now has GOLF first with the Head tag, and BRAVO has no tag.
    - Go to the Offices tab: the HRMO row reads `Head: GOLF, ALFA`.
    - In the database, GOLF's status is still `Casual`.
  - `'Cancel, or closing the question, changes nothing'`: choose DELTA, answer Cancel, then choose DELTA again and call `onDismiss`. BRAVO is still the only Head in the database, and no toast shows.
  - `'choosing the current Head of Office again keeps them as Head'`: choose BRAVO and Confirm. BRAVO is the only Head, and there is no error.
  - `'a failed save shows the error and keeps the old Head of Office'`: make `mockDb.runAsync` reject once. Choose GOLF and Confirm. The screen shows `Couldn't save. Try again.`, BRAVO keeps the Head tag, and no toast shows.
  - `'a double tap on Confirm saves once without an error'`: choose GOLF, then press Confirm twice in one `act`. `runAsync` is called once for the update, and there is no error text.
- [ ] **Step 2: Run** `npx jest tests/set-head.test.tsx`. Expected: FAIL, the button is not found.
- [ ] **Step 3: Implement** in `src/app/office/[office].tsx` as described under UI.
- [ ] **Step 4: Run** the file and then the whole suite. Expected: PASS. Mutation checks:
  - Drop the ref guard: the double-tap test goes red.
  - Filter the options by `isHead` instead of `office`: the list test goes red.
  - Show the toast before the write: the failure test goes red.
- [ ] **Step 5: Commit** `feat: set or change the Head of Office from an Office`.

---

## Test scope

```
Feature: Phase 3b — Set the Head of Office, US-10
Seams: US-10 e2e: happy path (Change Head of Office → choose → Confirm → toast, Office list and Offices row update), real native confirm dialog and toast, layout at 360dp (catches: real Alert and back-dismiss behavior, look; misses: failure paths, which can't be forced on the phone) | integration: label switch, Office-only A–Z list, Cancel and dismiss, re-choosing the current Head, failed save, double tap, several Heads become one, other Offices untouched, status unchanged (catches: every rule against real SQLite and the real router; misses: native dialog and toast rendering)
Feature tests: unit for setHead, integration for the Office screen (tests/set-head.test.tsx); phone checklist for US-10
Regression E2E: Phase 1 US-4 (OfficeScreen in its Shipped as gains the header button) and US-3 (detail shows Head of <Office> from the changed mark): rerun Phase 1 lines for the Office list and the detail Head line. Phase 0, 2 and 3a: no shared files changed, only the roster they read
System E2E: none (CW-2 ends with US-8, Phase 4)
Full E2E run: no, no schema, dependency or shared-function change, and Part two is not complete
```

**Phone checklist data safety.** The phone holds real Heads of Office. The checklist uses GSO, where `ZZTEST US6, ALPHA` is already a Head next to the real Head(s):
1. First, write down GSO's `Head:` line from the Offices tab.
2. Make `ZZTEST US6, BRAVO` Head of GSO.
3. Restore: make the real Head Head of GSO again with US-10. That also clears both ZZTEST marks.
4. If GSO had 2 or more real Heads, turn the others back on with Edit → Head of Office switch (US-7), which marks only that Employee.
