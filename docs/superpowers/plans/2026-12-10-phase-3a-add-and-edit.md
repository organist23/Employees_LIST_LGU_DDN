# Phase 3a — Add and Edit Employees Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Change note (approved 2026-12-10, commit `d0d4baf`):** a new Office takes an abbreviation (letters and digits, up to 10, uppercase) and an optional full name, and stays in the picker with 0 Employees. The form's Head of Office switch marks only this Employee. Moving a Head to another Office turns the switch off with a note. Phase 3 split into 3a (US-6, US-7) and 3b (US-10). Checklist `ZZTEST` Employees stay until Phase 4.

**Goal:** The owner can add an Employee (with a new Office if needed) and edit one, and every screen shows the change at once.

**Architecture:** First writes in the app. `src/db.ts` gains parameterized inserts and updates plus an additive `offices` table for owner-added Offices. The roster context grows from `Employee[]` to the Employees, the merged Office names (the 26 plus added ones) and a `refresh()` that reloads both after a write. One form screen, `src/app/employee-form.tsx`, serves add (`/employee-form`) and edit (`/employee-form?id=<id>`). Validation and duplicate detection are pure functions in `src/employeeForm.ts`.

**Tech Stack:** Expo SDK 58 in Expo Go: expo-sqlite, expo-router (`usePreventRemove`), React Native `Modal`, `Switch`, `Alert`, `ToastAndroid`. No new dependencies.

**Spec:** `spec.md` US-6, US-7. Design: `MASTER.md`, `pages/search.md` (FAB, no-results "Add employee" button).

## Global Constraints

- SQL only with `?` parameters. Never build SQL from input.
- Names saved through `cleanName` (trim, single spaces, uppercase). `cleanName` moves to `src/names.ts`, and `scripts/seed/names.ts` re-exports it.
- Employment Status only from `STATUSES` (the picker offers nothing else, and the table's CHECK rejects the rest).
- The roster in memory changes only through `refresh()` after a successful write.
- Safeguards (reversible edit): field errors under each field, saving state, double-tap guard, success toast, failure message keeping the form. "Discard changes?" on leaving a changed form.
- Theme tokens only. Inputs follow MASTER.md: 1dp `color.border`, radius 8, 16sp, 48dp tall, focus border `color.primary`. Labels visible above each field (14sp, mutedForeground). Errors under the field in `color.destructive`, 14sp. Primary button: `color.accent`, `onPrimary` text, radius 8, 48dp.
- Tests and the checklist never use real names. Phone test Employees are named `ZZTEST <story>`.

## Review Focus

1. **Saving twice by double tap.** Exactly one row is written. Test in Task 4.
2. **A failed write** (disk full, CHECK error). The form keeps every typed value and shows `Couldn't save. Try again.`. Nothing in the roster changes. Test in Task 4.
3. **Leaving after a failed or unsaved edit.** "Discard changes?" appears. After a successful save, leaving does not ask. Test in Task 5.
4. **New Office abbreviation edge cases:** ` mo `, `M.O.`, `ABCDEFGHIJK`, an existing abbreviation in lowercase. Test in Task 2.
5. **Editing an Employee into an exact copy of another Employee** fires the duplicate warning, but saving them unchanged does not warn about themselves. Test in Tasks 2 and 5.

---

### Task 1: Writes and the offices table

**Files:** Create `src/names.ts`. Modify `src/db.ts`, `scripts/seed/names.ts`, `tests/db.test.ts`.

**Interfaces (produces):**
```ts
// src/names.ts
export function cleanName(s: unknown): string;
// src/db.ts
export async function addEmployee(db: Db, e: SeedEmployee): Promise<number>; // new id
export async function updateEmployee(db: Db, id: number, e: SeedEmployee): Promise<void>;
export type AddedOffice = { abbr: string; fullName: string };
export async function listOffices(db: Db): Promise<AddedOffice[]>;
export async function addOffice(db: Db, o: AddedOffice): Promise<void>;
```
`migrate` adds `CREATE TABLE IF NOT EXISTS offices (abbr TEXT PRIMARY KEY, full_name TEXT NOT NULL DEFAULT '')`. Additive: existing installs get it at next launch. No existing data moves.

- [ ] **Step 1: Failing tests** in `tests/db.test.ts` (real SQLite via `openTestDb`):
  - `adding an Employee stores it and returns its id`: listed by `listEmployees` with `isHead` true.
  - `editing an Employee changes only that Employee`.
  - `an Employment Status outside the fixed list is refused`: `addEmployee` with `'Intern'` rejects, and no row is written.
  - `an added Office is listed and survives with no Employees`.
  - `migrate twice keeps added Offices` (rerun `migrate`).
- [ ] **Step 2:** `npx jest tests/db.test.ts` → FAIL.
- [ ] **Step 3:** Implement. Move `cleanName` and re-export it from `scripts/seed/names.ts`.
- [ ] **Step 4:** `npx jest` → pass, seed tests unchanged. Mutation check: drop the `WHERE id = ?` in the update, and confirm red.
- [ ] **Step 5:** Commit `feat: save new and edited Employees and added Offices`.

### Task 2: Form rules

**Files:** Create `src/employeeForm.ts`, `tests/employeeForm.test.ts`.

**Interfaces (produces):**
```ts
export type EmployeeForm = { lastName: string; firstName: string; middleName: string; suffix: string; office: string; status: EmploymentStatus | ''; isHead: boolean };
export type FormErrors = Partial<Record<'lastName' | 'firstName' | 'office' | 'status', string>>;
export function validateEmployee(f: EmployeeForm): FormErrors; // 'Enter a last name', 'Enter a first name', 'Choose an Office', 'Choose an Employment Status'
export function toSeedEmployee(f: EmployeeForm): SeedEmployee;   // cleanName on the four name fields
export function findDuplicate(roster: Employee[], f: EmployeeForm, editingId?: number): Employee | undefined; // same formatName after cleaning, same Office, not editingId
export function validateOffice(abbr: string, existing: string[]): string | null; // null = ok
```
`validateOffice` messages: `Enter an abbreviation`, `Use letters and numbers only`, `Use 10 characters or fewer`, `<ABBR> already exists`. Compare after `toUpperCase()` and removing spaces. A blank-only name counts as missing.

- [ ] **Step 1: Failing tests:** each required-field message; spaces-only last name → error; `toSeedEmployee` uppercases and collapses `'  dela   cruz '` → `DELA CRUZ`; duplicate found ignoring case and spacing; not found in another Office; not found for `editingId` itself; `validateOffice` for `''`, `M.O.`, `ABCDEFGHIJK`, `' mo '` vs `['MO']` → `MO already exists`, `NEWOFC` → null.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `npx jest` → pass, mutation check (drop the `editingId` exclusion → red).
- [ ] **Step 5:** Commit `feat: form rules for Employees and new Offices`.

### Task 3: Roster with Offices and refresh

**Files:** Modify `src/employees.tsx`, `src/offices.ts`, `src/app/_layout.tsx` (`Roster`), the three screens calling `officeName`/`officeSummaries`, `tests/helpers/router.tsx`, affected tests.

**Interfaces:**
```ts
// src/employees.tsx
export type RosterValue = { employees: Employee[]; officeNames: Record<string, string>; refresh: () => Promise<void> };
export const RosterContext: React.Context<RosterValue>;
export const useEmployees: () => Employee[];          // unchanged for readers
export const useOfficeNames: () => Record<string, string>; // OFFICE_NAMES merged with added Offices
export const useRefresh: () => () => Promise<void>;
// src/offices.ts (signature change)
export function officeName(office: string, names?: Record<string, string>): string; // defaults to OFFICE_NAMES
export function officeSummaries(roster: Employee[], names?: Record<string, string>): OfficeSummary[];
export function allOffices(roster: Employee[], names: Record<string, string>): string[]; // picker list: every named Office plus any Office used by an Employee, A–Z
```
`Roster` loads `listEmployees` and `listOffices` together. `refresh` reloads both. A failed refresh after a write goes to the existing error screen.

- [ ] **Step 1: Failing tests:** `officeName('NEWOFC', {...OFFICE_NAMES, NEWOFC: 'New Office'})` → `New Office`. `allOffices` includes all 26, an added Office with 0 Employees, and an unknown Office in use, A–Z. Layout test: `refresh` after a direct `addEmployee` on the mocked DB shows the new name (mock `getAllAsync` by SQL).
- [ ] **Step 2–4:** FAIL, implement, pass. All earlier screen tests stay green (helper passes `officeNames: OFFICE_NAMES`, a no-op `refresh`).
- [ ] **Step 5:** Commit `feat: roster context holds added Offices and refreshes after writes`.

### Task 4: Add an Employee

**Files:** Create `src/app/employee-form.tsx`, `src/PickerModal.tsx`, `src/AddButton.tsx`, `tests/employee-form.test.tsx`. Modify `src/app/(tabs)/index.tsx`, `src/app/(tabs)/offices.tsx`, `src/app/_layout.tsx` (Stack screen `employee-form`, title `Add employee` or `Edit employee`), `tests/helpers/router.tsx`.

Components (built once, named here):
- `AddButton`: 56dp circle, `color.accent`, Ionicons `add` 28 `onPrimary`, absolute bottom-right `space.md`, `accessibilityLabel="Add employee"`, press → `router.push('/employee-form')`. On Search and Offices.
- `PickerModal({ visible, title, options, selected, onSelect, onClose, footer? })`: RN `Modal` (slide, transparent), a sheet `color.card` radius 16 at the bottom, max 70% height, title 16 bold, `FlatList` rows 48dp min with a check icon on the selected one, Close button 44dp. The Office picker passes a `footer` "Add new Office" that expands to the abbreviation and full-name inputs with an Add button and `validateOffice` errors.
- Search no-results: add an `Add employee` primary button under the message.

Form screen (`ScrollView`, `keyboardShouldPersistTaps="handled"`, `space.md` padding, `space.md` between fields): Last name*, First name*, Middle name, Suffix (TextInput, `autoCapitalize="characters"`), Office* (pressable field showing `ABBR · full name` or `Choose an Office`), Employment Status* (pressable field), Head of Office (`Switch`, 44dp row). A Save button at the bottom: `Save`, or an `ActivityIndicator` with `Saving…` while disabled.

Save flow: validate → errors under fields (focus stays) → duplicate → `Alert.alert('Possible duplicate', '<FULL NAME> already works in <OFFICE>.', [Cancel, Save anyway])` → write (a ref guard blocks a second run) → `refresh()` → `ToastAndroid.show('Employee added', SHORT)` → `router.back()`. Failure → `Couldn't save. Try again.` above Save in `color.destructive`, values kept.

- [ ] **Step 1: Failing tests** (`jest.mock('expo-sqlite', …)` returns an `openTestDb()` seeded through `migrate` and `addEmployee`, rendered through the real `Roster` and router; `ToastAndroid.show` and `Alert.alert` spied as the native boundary):
  - `the + button opens the add form` (Search and Offices).
  - `no results offers Add employee`.
  - `saving without the required fields shows an error under each`.
  - `a new Employee is saved in uppercase and appears in search, Offices and Dashboard` (Toast `Employee added`, count changes).
  - `the Office picker lists empty Offices and can add a new Office with a full name`, then the new Office row shows the full name.
  - `a new Office that already exists is refused` (`mo`).
  - `a possible duplicate asks before saving, and Cancel saves nothing`. `Save anyway` saves one.
  - `a double tap on Save writes one Employee`.
  - `a failed save keeps the form and shows the error` (make `runAsync` reject once).
  - `Employment Status offers only the six fixed values`.
- [ ] **Step 2–4:** FAIL, implement, pass. Mutation checks: remove the ref guard, remove `refresh()`, and confirm red.
- [ ] **Step 5:** Commit `feat: add an Employee`.

### Task 5: Edit an Employee

**Files:** Modify `src/app/employee/[id].tsx` (Edit button), `src/app/employee-form.tsx`, `tests/employee-form.test.tsx`.

- Detail screen: an `Edit` secondary button (MASTER secondary: 2dp `color.primary` border, radius 8, 48dp, Ionicons `create-outline`) under the card, press → `/employee-form?id=<id>`.
- Edit mode: fields filled. Save → `updateEmployee` → `refresh()` → Toast `Changes saved` → `router.back()`. Duplicate check excludes this Employee.
- `usePreventRemove(dirty && !saved, …)`: `Alert.alert('Discard changes?', undefined, [Cancel, Discard])`. Discard leaves. Cancel stays.
- Head move rule: when editing an Employee who was a Head, changing the Office sets `isHead` false and shows `Head of Office removed: moved to another Office` under the switch (muted, 14sp). Turning the switch back on hides the note.

- [ ] **Step 1: Failing tests:**
  - `Edit opens the form filled with the current values`.
  - `saving edits shows Changes saved and the detail screen shows the new values`.
  - `saving an Employee unchanged does not warn about themselves`.
  - `editing into another Employee's name and Office warns`.
  - `leaving with unsaved changes asks Discard changes?, and Cancel stays` (Discard leaves).
  - `leaving after saving does not ask`.
  - `moving a Head of Office to another Office turns the switch off with a note`.
- [ ] **Step 2–4:** FAIL, implement, pass. Mutation check: drop the move rule, and confirm red.
- [ ] **Step 5:** Commit `feat: edit an Employee`.

---

## Test scope

```
Feature: Phase 3a — Add and edit Employees, US-6, US-7
Seams:
  US-6/US-7 integration (Jest, real SQLite via node:sqlite behind expo-sqlite's hook, real router and Roster; Alert/Toast spied at the native boundary): required fields, uppercase, Office picker incl. empty and new Offices, new Office validation, duplicate warning + Cancel/Save anyway, double tap, failed save, fixed statuses, refresh across Search/Offices/Dashboard, edit prefill, self-duplicate, Discard prompt, Head move rule. Catches: logic, DB writes, refresh, routing. Misses: real keyboard, native dialogs and toasts, Modal behavior on device, expo-sqlite on device.
  US-6/US-7 e2e (phone checklist, ZZTEST Employees kept until Phase 4): add from +, from no-results, with a new Office; edit name and Office; Discard prompt via the back gesture; toasts; look at 412dp and ≈360dp. Catches: device dialogs, toast, keyboard, back gesture, persistence across app restart. Misses: none beyond integration.
Feature tests: unit for src/employeeForm.ts and src/db.ts writes, integration for the form; phone checklist for US-6, US-7
Regression E2E: Phase 0 US-2 (Search screen gains + and no-results button), Phase 1 US-3/US-4 (detail gains Edit, Offices gains +, office names now from context), Phase 2 US-5 (counts after writes). Schema change (new table) → Full E2E run.
System E2E: none new (CW-2 ends with US-8, owned by Phase 4)
Full E2E run: yes, the diff changes the schema (new offices table)
```
