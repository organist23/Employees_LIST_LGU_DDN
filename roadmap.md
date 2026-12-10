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

### Phase 1 — Employee detail and Offices NEXT

Covers US-3, US-4.

- Tapping a result opens the Employee's details
- Offices tab lists Offices with full name, count and Head of Office, and each Office's Employees

**Done when:** US-3 and US-4 pass, and the CW-1 system spec (seed → search → detail) passes.

Deliberately not built, and why: Edit and Delete on the detail screen, because Phases 3–4 own them.

### Phase 2 — Dashboard LATER

Covers US-5.

- Dashboard tab with the total and a count per Employment Status, each opening its list

## Part two — Maintain the roster

### Phase 3 — Add and edit Employees LATER

Covers US-6, US-7, US-10.

- Add form from "+" and from no-results
- Edit from the detail screen, with the duplicate-name warning
- Set or change an Office's Head of Office from its Employee list

### Phase 4 — Delete Employees LATER

Covers US-8.

- Delete with confirmation from the detail screen

**Done when:** US-8 passes, and the CW-2 system spec (add → search → edit → dashboard → delete) passes.

### Phase 5 — Export to Excel LATER

Covers US-9.

- Export all Employees to `.xlsx` through the share sheet
