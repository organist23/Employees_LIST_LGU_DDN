# Phase 1 — Employee Detail and Offices Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Change note (approved 2026-12-10, commit `ae97abc`):** US-3 and US-4 changed before the build. Office rows show the full Office name and the Head of Office (`No Head of Office` when none, every name when several). A Head's detail screen shows `Head of <Office>`. The 26 full names are in spec.md Assumptions.

**Goal:** Tapping an Employee opens their details, and an Offices tab lists every Office with its full name, Employee count and Head of Office, then that Office's Employees.

**Architecture:** Everything reads the in-memory roster from `useEmployees()` (Phase 0), so no new SQL. A pure module `src/offices.ts` holds the 26 full names and groups the roster by Office. Expo Router gets a `(tabs)` group (Search, Offices) inside the root Stack, plus two pushed screens: `office/[office]` and the real `employee/[id]`.

**Tech Stack:** Expo SDK 58 in Expo Go, expo-router 58 (`Tabs` from `expo-router/tabs`), React Native 0.88, @expo/vector-icons (Ionicons), Jest (jest-expo) with RNTL v14 and `expo-router/testing-library`.

**Spec:** `spec.md` (US-3, US-4, CW-1). Glossary: `GLOSSARY.md`. Design: `design-system/lgu-employee-inventory/MASTER.md` and `pages/search.md`. No ADRs.

## Global Constraints

- Only what Expo Go ships. No new dependencies.
- Colors, spacing and fonts come only from `src/theme.ts`. No raw hex or ad hoc spacing in components.
- Touch targets at least 44×44dp. List rows at least 56dp, whole row tappable, visible pressed state (`color.muted`).
- Text at least 14sp. Primary text 16sp. Contrast 4.5:1 (foreground or mutedForeground on card/background).
- Android phone, portrait, light mode, checked at 412dp and ≈360dp.
- Name format is `formatName` from `src/search.ts`, `LAST, FIRST MIDDLE SUFFIX` with no stray spaces.
- Glossary terms in UI text and test names: Employee, Office, Employment Status, Head of Office.
- Tabs this phase: Search, Offices. No Dashboard tab (Phase 2), no Add, Edit or Delete controls (Phases 3–4). A control with no working behavior does not ship.
- RNTL v14: `await render(...)` and `await fireEvent...`.
- No real names in tests or the checklist.

## Review Focus

1. **An Office abbreviation not in the 26-name table** (an old or hand-typed value). The row shows the abbreviation with no full-name line and does not crash. Test in Task 1 (`officeName` returns `''`) and Task 2.
2. **Opening an Employee that no longer exists** (stale link, later a delete). The detail screen shows `Employee not found`, not a blank or a crash. Test in Task 4.
3. **Opening an Office with no Employees** (stale link after its last Employee is moved). The screen shows `No Employees in this Office`. Test in Task 3.
4. **Two Heads of Office in one Office.** Both names show, A–Z, comma-separated, and both come first in the Office's list. Test in Tasks 1 and 3.
5. **Long text at 360dp** (`MDRRMO`'s 57-character full name, a long Head name). It wraps, never truncates the count, and nothing overlaps. Checklist line V.3.

---

## File Structure

| Path | Change | Responsibility |
|---|---|---|
| `src/offices.ts` | create | `OFFICE_NAMES`, `officeName`, `officeSummaries`, `officeMembers` |
| `scripts/seed/names.ts` | modify | `OFFICES = Object.keys(OFFICE_NAMES)`, so the list exists once |
| `src/EmployeeRow.tsx` | create | `EmployeeRow`, `HeadTag`, moved out of the Search screen so the Office list reuses them |
| `src/app/index.tsx` → `src/app/(tabs)/index.tsx` | move + modify | Search screen, now using `EmployeeRow` |
| `src/app/(tabs)/_layout.tsx` | create | Bottom tabs: Search, Offices |
| `src/app/(tabs)/offices.tsx` | create | Offices tab |
| `src/app/office/[office].tsx` | create | One Office's Employees |
| `src/app/employee/[id].tsx` | rewrite | Employee detail |
| `src/app/_layout.tsx` | modify | Stack screens: `(tabs)`, `office/[office]`, `employee/[id]` |
| `tests/offices.test.ts` | create | grouping logic |
| `tests/offices-screen.test.tsx`, `tests/office-screen.test.tsx`, `tests/employee-screen.test.tsx` | create | screen tests |
| `tests/search-screen.test.tsx`, `tests/layout.test.tsx` | modify | new import path, route map, CW-1 |

---

### Task 1: Office names and grouping

**Files:** Create `src/offices.ts`, `tests/offices.test.ts`. Modify `scripts/seed/names.ts`.

**Interfaces:**
- Consumes: `Employee` (`src/types.ts`), `formatName` (`src/search.ts`).
- Produces:
  ```ts
  export const OFFICE_NAMES: Record<string, string>; // 26 entries, exactly spec.md Assumptions
  export function officeName(office: string): string; // full name, '' when unknown
  export type OfficeSummary = { office: string; fullName: string; count: number; heads: Employee[] };
  export function officeSummaries(roster: Employee[]): OfficeSummary[];
  export function officeMembers(roster: Employee[], office: string): Employee[];
  ```
  `roster` is always `useEmployees()` order (`listEmployees`: last, first, middle). Both functions keep that order inside a group (`Array.prototype.sort` is stable), with a one-line comment saying so.

- [ ] **Step 1: Write the failing tests** in `tests/offices.test.ts`, with a hand-built roster (fake names) in A–Z order:
  - `every Office has its full name from the spec`: `Object.keys(OFFICE_NAMES)` has 26 entries, `OFFICE_NAMES.GSO === 'General Services Office'`, `OFFICE_NAMES.MASSO === "Municipal Assessor's Office"`, `officeName('XYZ') === ''`.
  - `lists only Offices that have Employees, A–Z, with counts and Heads of Office`: roster GSO×2 (1 Head), MO×1 (no Head), HRMO×3 (2 Heads) → `[{office:'GSO',count:2,heads:[1 name]}, {office:'HRMO',count:3,heads:[2, A–Z]}, {office:'MO',count:1,heads:[]}]`. `fullName` filled. No `SB` entry.
  - `an empty roster has no Offices`: `[]`.
  - `an Office's Employees list Heads of Office first, then the rest A–Z`: HRMO → both Heads A–Z, then the other.
  - `an Office with no Employees has an empty list`: `officeMembers(roster, 'SB')` → `[]`.
- [ ] **Step 2:** `npx jest tests/offices.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement `src/offices.ts`. Change `scripts/seed/names.ts` to `export const OFFICES = Object.keys(OFFICE_NAMES);` (import from `../../src/offices`), keeping `mapOffice` unchanged.
- [ ] **Step 4:** `npx jest` → all pass (seed parse tests unchanged). Mutation check: drop the Head sort and swap the A–Z sort, and confirm the tests go red.
- [ ] **Step 5:** Commit `feat: group Employees by Office with full names and Heads of Office`.

### Task 2: Bottom tabs and the Offices tab

**Files:** Create `src/EmployeeRow.tsx`, `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/offices.tsx`, `tests/offices-screen.test.tsx`. Move `src/app/index.tsx` to `src/app/(tabs)/index.tsx`. Modify `src/app/_layout.tsx`, `tests/search-screen.test.tsx` (import path), `tests/layout.test.tsx` (route map).

**Interfaces:**
- Consumes: Task 1, `useEmployees`, `formatName`, `Match` type.
- Produces:
  ```ts
  export const EmployeeRow: React.MemoExoticComponent<(p: { employee: Employee; ranges?: [number, number][]; meta: string }) => JSX.Element>;
  export function HeadTag({ label }: { label: string }): JSX.Element; // 'Head' or 'Head of GSO'
  ```
  `EmployeeRow` is the Search screen's current `Row` + `Highlighted`, moved unchanged (testID `employee-name`, accessibilityLabel = full name, press → `router.push('/employee/<id>')`), wrapped in `React.memo`. Search passes `meta={`${office} · ${status}`}`.

Layout:
- `(tabs)/_layout.tsx`: `Tabs` with `tabBarActiveTintColor: color.accent`, `tabBarInactiveTintColor: color.mutedForeground`, label font `font.bold`, 12sp, `tabBarStyle` card background with a `color.border` top border. `index`: title `Search`, Ionicons `search`, `headerShown: false`. `offices`: title `Offices`, Ionicons `business`, header shown, header title `font.bold`.
- Root Stack: `(tabs)` with `headerShown: false`, `office/[office]` (title set by the screen), `employee/[id]` titled `Employee`.
- Offices row (inline in `offices.tsx`, `FlatList` with memoized row, `color.border` 1dp separators, card background, `space.md` horizontal and `space.sm + space.xs` vertical padding, min 56dp, Ionicons `chevron-forward` 20 mutedForeground on the right, `accessibilityRole="button"`, `accessibilityLabel` = `<abbr>, <full name>, <count>, <head line>`):
  - Line 1: abbreviation `font.bold` 16 foreground. Count right-aligned, `font.regular` 14 mutedForeground: `1 Employee` or `<n> Employees`.
  - Line 2 (only when the full name is known): full name, `font.regular` 14 mutedForeground.
  - Line 3: `Head: <name>, <name>` `font.regular` 14 foreground, or `No Head of Office` 14 mutedForeground.
  - Press → `router.push('/office/<abbr>')`.
  - Empty roster: `No Employees yet` centered, 16 mutedForeground.

- [ ] **Step 1: Write the failing tests** in `tests/offices-screen.test.tsx`, rendering the screen inside `EmployeesContext.Provider`:
  - `lists Offices A–Z with full name and Employee count`: texts in order `GSO`, `HRMO`, `MO`, plus `General Services Office`, `2 Employees`, `1 Employee`.
  - `each Office shows its Head of Office`: `Head: <GSO Head name>`.
  - `an Office with two Heads of Office lists both, comma-separated`: `Head: <A>, <B>`.
  - `an Office with no Head of Office says so`: `No Head of Office` on MO.
  - `an Office with no Employees is not listed`: no `SB` text.
  - `an unknown Office shows only its abbreviation`: Employee in `XYZ` → `XYZ` row and no crash.
  - `counts and Heads of Office follow the roster without a restart`: re-render with an added Head in MO → `2 Employees` and `Head: …` replace the old text.
  - In `tests/layout.test.tsx` route map: `{ _layout: RootLayout, '(tabs)/_layout': TabsLayout, '(tabs)/index': Search, '(tabs)/offices': Offices, 'office/[office]': OfficeScreen, 'employee/[id]': EmployeeDetail }`. Add `the Offices tab opens from the tab bar`: press `Offices` tab → `MTO` row visible.
- [ ] **Step 2:** `npx jest` → new tests FAIL. Existing Search tests pass after only the import path change.
- [ ] **Step 3:** Implement. Move the file with `git mv` so history follows.
- [ ] **Step 4:** `npx jest` and `npm run typecheck` → pass. Mutation check: make the head line ignore the second Head, show the count off by one, and confirm red.
- [ ] **Step 5:** Commit `feat: Offices tab with full names, counts and Heads of Office`.

### Task 3: One Office's Employees

**Files:** Create `src/app/office/[office].tsx`, `tests/office-screen.test.tsx`.

**Interfaces:**
- Consumes: `officeMembers`, `officeName` (Task 1), `EmployeeRow` (Task 2).
- Produces: route `/office/<abbr>`.

Screen: `useLocalSearchParams<{ office: string }>()`. Sets `<Stack.Screen options={{ title: office }} />`. A header block above the list, `space.md` padding: full name `font.regular` 14 mutedForeground (when known). `FlatList` of `EmployeeRow` with `meta={status}` and the `Head` tag on Heads. Empty: `No Employees in this Office`, 16 mutedForeground.

- [ ] **Step 1: Write the failing tests** with `renderRouter` (route map from Task 2, initial URL `/office/HRMO`):
  - `an Office lists its Heads of Office first with the Head tag, then the rest A–Z`: `employee-name` labels in order [Head A, Head B, other], two `Head` texts.
  - `shows the Office's full name`: `Human Resource Management Office`.
  - `tapping an Employee opens their details`: press a name → detail screen shows that name.
  - `an Office with no Employees says so`: `/office/SB` → `No Employees in this Office`.
- [ ] **Step 2:** `npx jest tests/office-screen.test.tsx` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npx jest` → pass. Mutation check: drop the Head-first order, and confirm red.
- [ ] **Step 5:** Commit `feat: list an Office's Employees, Heads of Office first`.

### Task 4: Employee detail and CW-1

**Files:** Rewrite `src/app/employee/[id].tsx`. Create `tests/employee-screen.test.tsx`. Modify `tests/layout.test.tsx`.

**Interfaces:**
- Consumes: `useEmployees`, `formatName`, `officeName`, `HeadTag`.

Screen (`ScrollView`, background, `space.md` padding): a card (`color.card`, radius 12, `space.lg` padding, 1dp `color.border`) holding:
- Full name `font.bold` 20 foreground (`accessibilityRole="header"`).
- For a Head: `HeadTag` with `Head of <office>` under the name.
- Field `Office`: label `font.regular` 14 mutedForeground, value abbreviation `font.bold` 16 foreground, full name under it `font.regular` 16 foreground (when known).
- Field `Employment Status`: same label and value styles.
- Fields separated by `space.md`.
- Not found: `Employee not found`, 16 mutedForeground, centered.

- [ ] **Step 1: Write the failing tests** with `renderRouter` at `/employee/<id>`:
  - `shows full name, Office with its full name, and Employment Status`: `CRUZ, ALAN`, `MTO`, `Municipal Treasurer's Office`, `Permanent`.
  - `empty middle name and suffix leave no stray space or comma`: name text is exactly `REYES, ANA`.
  - `a Head of Office shows which Office they head`: `Head of MTO`.
  - `an Employee who is not a Head of Office shows no Head line`: no text matching `/^Head/`.
  - `an Employee that no longer exists shows not found`: `/employee/999` → `Employee not found`.
  - In `tests/layout.test.tsx`, `CW-1: a seeded Employee is found by name and opened`: full app with the mocked SQLite rows → type `cruz` in `Search employees` → press `CRUZ, ALAN` → `Municipal Treasurer's Office` and `Permanent` visible.
- [ ] **Step 2:** `npx jest` → new tests FAIL.
- [ ] **Step 3:** Implement. Remove the placeholder comment.
- [ ] **Step 4:** `npx jest` and `npm run typecheck` → pass. Mutation check: show the Head line for everyone, drop the full name, and confirm red.
- [ ] **Step 5:** Commit `feat: Employee detail with Office full name and Head of Office`.

---

## Test scope

```
Feature: Phase 1 — Employee detail and Offices, US-3, US-4
Seams:
  US-3 integration (Jest, RNTL + expo-router/testing-library): full name, Office abbreviation and full name, Employment Status, "Head of <Office>" only for Heads, no stray space/comma, not-found state. Catches: render and lookup bugs. Misses: real navigation feel, fonts, look on device.
  US-3 e2e (phone checklist): open an Employee from Search and from an Office, see details, back returns to the same place; look at 412dp and ≈360dp. Catches: real navigation, fonts, layout. Misses: edge states (integration covers them).
  US-4 integration (Jest): Offices A–Z, counts, full names, Head line, two Heads, No Head of Office, 0-Employee Office hidden, unknown Office, roster change updates counts and Heads, Heads first in an Office, tap opens detail, empty Office state. Catches: grouping, ordering, render bugs. Misses: tab bar on device, scroll, look.
  US-4 e2e (phone checklist): Offices tab shows real Offices with Heads, counts match the seed report, tap Office → Employees → detail, long names wrap at ≈360dp. Catches: real data, tab bar, layout. Misses: adds/edits/deletes (no writes until Phase 3; integration covers the refresh).
Feature tests: unit for src/offices.ts, screen tests for Offices, Office, Employee detail; phone checklist for US-3 and US-4
Regression E2E: Phase 0 US-2 checklist lines (search opens focused, filter as you type, open result and back keeps query), because the Search screen moved into the tab group and `_layout.tsx` (RootLayout) changed. US-1 not rerun: seed code and tables unchanged.
System E2E: CW-1 (seed → search → detail): Jest full-app test in tests/layout.test.tsx plus one phone checklist line
Full E2E run: no. Phase 1 doesn't complete Part one, no schema, dependency or business-rule change.
```
