# Roadmap

## Part one — Find any Employee

### Phase 0 — Seed and search ✅ DONE (merged `1b5b592`, 2026-12-10)

Search is the app's main purpose, and it proves the whole stack: Excel → seed report → SQLite on the phone → instant search.
Covers US-1, US-2.

- Approved seed report, with the roster loaded on first launch
- Search tab opens focused, filters by name as you type, shows Office and Employment Status

**Done when:** the app on an Android phone holds exactly the approved seed report's Employees, and the US-2 criteria pass, including 100 ms per keystroke. — **Verified** 2026-12-10. Results: `docs/test-results/PHASE-0-TEST-RESULTS.md`.

Shipped as `scripts/seed/` (`parseJoReceiving`, `parsePermCasual`, `mapOffice`, `splitSuffix`, `cleanName`, `build.ts`, `placeholder.mjs`), `src/db.ts` (`migrate`, `seedIfEmpty`, `listEmployees`), `src/search.ts` (`searchEmployees`, `formatName`), `src/employees.tsx` (`EmployeesContext`, `useEmployees`), `src/theme.ts`, `src/app/_layout.tsx` (`RootLayout`, `Roster`), `src/app/index.tsx` (`Search`), `src/app/employee/[id].tsx` (placeholder). Tables: `employees`, `meta`.

Deliberately not built, and why: tapping a result opens only a placeholder screen, because Phase 1 owns the detail screen. Offices tab, Dashboard and "Add employee" buttons are not shown, because Phases 1–3 own them.

Conventions later phases inherit: screens live in `src/app/` (SDK 58 Expo Router); colors, spacing and fonts come only from `src/theme.ts`; screens read the roster through `useEmployees()`, so a write must refresh that list; Jest seams are `tests/helpers/sqlite.ts` (real SQLite in Node) and `expo-router/testing-library` with only expo-sqlite and fonts mocked; RNTL v14 `render` and `fireEvent` are awaited; E2E is the owner's phone checklist with no real names in committed files; never run the dev server with `--tunnel`.

### Phase 1 — Employee detail and Offices ✅ DONE (merged `5368eb4`, 2026-12-10)

Covers US-3, US-4.

- Tapping a result opens the Employee's details
- Offices tab lists Offices with full name, count and Head of Office, and each Office's Employees

**Done when:** US-3 and US-4 pass, and the CW-1 system spec (seed → search → detail) passes. — **Verified** 2026-12-10. Results: `docs/test-results/PHASE-1-TEST-RESULTS.md`.

Shipped as `src/offices.ts` (`OFFICE_NAMES`, `officeName`, `officeSummaries`, `officeMembers`), `src/EmployeeRow.tsx` (`EmployeeRow`, `HeadTag`), `src/app/(tabs)/_layout.tsx` (`TabsLayout`), `src/app/(tabs)/index.tsx` (`Search`, moved from `src/app/index.tsx`), `src/app/(tabs)/offices.tsx` (`Offices`), `src/app/office/[office].tsx` (`OfficeScreen`), `src/app/employee/[id].tsx` (`EmployeeDetail`), `src/app/_layout.tsx` (`RootLayout`), `scripts/seed/names.ts` (`OFFICES` now from `OFFICE_NAMES`). Tables: none changed.

Deliberately not built, and why: Edit and Delete on the detail screen, because Phases 3–4 own them.

Conventions later phases inherit: tabs live in `src/app/(tabs)/` and pushed screens at the `src/app/` root, so a new tab adds one `Tabs.Screen` in `(tabs)/_layout.tsx`; Office full names come only from `officeName()`; Employee rows reuse `EmployeeRow` and the Head mark reuses `HeadTag`; screen tests drive the real router through `renderApp` and the shared `screens` map in `tests/helpers/router.tsx`, so a new screen is added there once.

### Phase 2 — Dashboard ✅ DONE (merged `547e1e0`, 2026-12-10)

Covers US-5.

- Dashboard tab with the total and a count per Employment Status, each opening its list

**Verified** 2026-12-10, with the full E2E run that closes Part one. Results: `docs/test-results/PHASE-2-TEST-RESULTS.md`.

Shipped as `src/status.ts` (`statusCounts`, `employeeCount`), `src/app/(tabs)/dashboard.tsx` (`Dashboard`), `src/app/status/[status].tsx` (`StatusScreen`), `src/app/(tabs)/_layout.tsx` (`TabsLayout`, Dashboard tab), `src/app/(tabs)/offices.tsx` (`Offices`, now uses `employeeCount`). Tables: none changed.

Conventions later phases inherit: Employee count wording comes only from `employeeCount()`; a route param that can hold spaces is pushed with `encodeURIComponent`; the Dashboard has no search box (owner decision 2026-12-10, Search stays the first tab).

## Part two — Maintain the roster

### Phase 3a — Add and edit Employees ✅ DONE (merged `2681497`, 2026-12-11)

Covers US-6, US-7.

- Add form from "+" and from no-results, with new Offices
- Edit from the detail screen, with the duplicate-name warning

Deliberately not built, and why: Set Head of Office from an Office (US-10), because Phase 3b owns it. Delete, because Phase 4 owns it, so checklist `ZZTEST` Employees stay on the phone until Phase 4's checklist deletes them first (owner decision 2026-12-10).

**Verified** 2026-12-11, with the full E2E run (schema change). Results: `docs/test-results/PHASE-3A-TEST-RESULTS.md`.

Shipped as `src/db.ts` (`addEmployee`, `updateEmployee`, `listOffices`, `addOffice`), `src/employeeForm.ts` (`validateEmployee`, `toSeedEmployee`, `findDuplicate`, `officeKey`, `validateOffice`), `src/app/employee-form.tsx` (`EmployeeFormScreen`), `src/PickerModal.tsx` (`PickerModal`), `src/AddButton.tsx` (`AddButton`), `src/employees.tsx` (`RosterContext`, `useOfficeNames`, `useRefresh`), `src/app/_layout.tsx` (`Roster` refresh), `src/offices.ts` (`allOffices`, `officeName` and `officeSummaries` take names), `src/names.ts` (`cleanName`), `src/app/(tabs)/index.tsx` (`Search`, + and no-results button), `src/app/(tabs)/offices.tsx` (`Offices`, +), `src/app/employee/[id].tsx` (`EmployeeDetail`, Edit). Tables: `offices` (new), `employees` (now written).

Conventions later phases inherit: every write calls `refresh()` after it succeeds, and a failed refresh never reports the write as failed; a write guards double taps with a ref and blocks back while it runs; Office full names come from `useOfficeNames()`, never `OFFICE_NAMES` directly; new Office keys pass `officeKey` and `validateOffice` (A–Z, 0–9, up to 10); tests answer native dialogs with `answer()` after they open; checklist test Employees are named `ZZTEST <story>`.

### Phase 3b — Set the Head of Office ✅ DONE (merged `a304684`, 2026-12-11)

Covers US-10.

- Set or change an Office's Head of Office from its Employee list

**Verified** 2026-12-11. Results: `docs/test-results/PHASE-3B-TEST-RESULTS.md`.

Shipped as `src/db.ts` (`setHead`), `src/app/office/[office].tsx` (`OfficeScreen`, Set/Change Head of Office), `src/PickerModal.tsx` (`PickerModal`, rows labelled by `label`). Tables: `employees` (`is_head` written per Office).

Conventions later phases inherit: a write that targets an Employee by id re-checks the row in the same SQL statement and throws when nothing changed, so a stale list never reports success; `PickerModal` rows are announced as `Choose <label>`; checklists that touch real data write the current values down first and restore them at the end.

### Phase 4 — Delete Employees ✅ DONE (merged `e50678d`, 2026-12-11)

Covers US-8.

- Delete with confirmation from the detail screen

**Done when:** US-8 passes, and the CW-2 system spec (add → search → edit → dashboard → delete) passes.

**Verified** 2026-12-11, with CW-2 in Jest and on the phone. Results: `docs/test-results/PHASE-4-TEST-RESULTS.md`.

Shipped as `src/db.ts` (`deleteEmployee`), `src/app/employee/[id].tsx` (`EmployeeDetail`, Delete). Test helpers `tests/helpers/native.ts` (`sqliteMock`, `fontsMock`) and `tests/helpers/app.tsx` (`freshDb`, `spyNative`, `answer`, `dialog`, `openApp`), and `tests/cw-2.test.tsx`. Tables: `employees` (rows deleted).

Conventions later phases inherit: full-app tests use `tests/helpers/app.tsx` and the two `jest.mock` lines from `tests/helpers/native.ts`; screen tests that only read and reach a screen using `useSQLiteContext` stub it; a destructive action leaves the screen before the roster reloads; a failed write targeting an id reloads the roster, so a stale list corrects itself; no `ZZTEST` Employee is left on the phone after a checklist.

### Phase 5 — Export to Excel ✅ DONE (merged `6f21543`, 2026-12-11)

Covers US-9.

- Export all Employees to `.xlsx` through the share sheet

**Verified** 2026-12-11, with the full E2E run (end of Part two, new dependencies). Results: `docs/test-results/PHASE-5-TEST-RESULTS.md`.

Shipped as `src/exportRoster.ts` (`exportRows`, `exportFileName`, `buildXlsx`, `shareRoster`), `src/app/(tabs)/dashboard.tsx` (`Dashboard`, Export to Excel). Dependencies: `xlsx` 0.20.3 (cdn.sheetjs.com tarball, hash-pinned), `expo-file-system`, `expo-sharing` (plugin in `app.json`).

Conventions later phases inherit: SheetJS comes from the cdn.sheetjs.com tarball, never the npm registry's stale `xlsx`; tests mock `expo-file-system` and `expo-sharing` at the native boundary and read the written bytes back with `XLSX.read`.

## Part three — Use the app without the PC

### Phase 6 — Installed APK ✅ DONE (merged `78b2df8`, 2026-12-15)

Covers US-11.

- Convert an Expo Go export into the seed, and build an installable APK with EAS

**Done when:** US-11 passes on the owner's phone.

Deliberately not built, and why: an import button in the app (not requested, the one-time conversion covers the move); carrying over added Offices (the export holds no Office full names, and an added Office with Employees cannot be re-added; the owner added none in Expo Go, 2026-12-11); Play Store release (personal use).

**Verified** 2026-12-15, with the full E2E run in the APK (end of Part three, new runtime). Results: `docs/test-results/PHASE-6-TEST-RESULTS.md`.

Shipped as `scripts/seed/parse.ts` (`parseExport`), `scripts/seed/fromExport.ts` (`npm run seed:from-export`), `scripts/seed/check-seed.mjs` (`npm run build:apk` gate), `src/types.ts` (`EXPORT_HEADER`), `eas.json` (preview APK profile), `.easignore`, `app.json` (`android.package`, EAS project id). Tables: none.

Conventions later phases inherit: a release is `npm run seed:from-export <export>` then `npm run build:apk`, installed over the previous APK; `.easignore` mirrors `.gitignore` except the seed, so a new ignore line goes in both; Node scripts never import from `src/` modules that pull in Expo native packages; app code stays within what Expo Go includes, so Expo Go remains the dev driver.
