# Phase 0 — Seed and Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Expo Go app that loads the approved roster into SQLite on first launch and opens on an instant name search.

**Architecture:** A Node seed builder (exceljs, dev only) reads the two receiving workbooks and writes `assets/seed/employees.json` plus `docs/seed-report.md`. The app imports that JSON, writes it into expo-sqlite once (guarded by a `meta` flag), loads all Employees into memory, and filters them with a pure search function on every keystroke.

**Tech Stack:** Expo (current SDK, run in Expo Go), TypeScript, expo-router, expo-sqlite, @expo-google-fonts/atkinson-hyperlegible, exceljs (dev), jest-expo, Node's built-in `node:sqlite` (tests only), Husky, Maestro.

**Spec:** `spec.md` (US-1, US-2). Glossary: `GLOSSARY.md`. Design: `design-system/lgu-employee-inventory/MASTER.md` and `pages/search.md`.

## Global Constraints

- Only libraries Expo Go includes at runtime. exceljs is a devDependency, never imported from `app/` or `src/`.
- Android phone, portrait, light mode. Check at 360dp and 412dp.
- Colors, spacing and font come from `src/theme.ts`, which copies MASTER.md: primary `#0F172A`, accent `#0369A1`, background `#F8FAFC`, foreground `#020617`, card `#FFFFFF`, muted foreground `#475569`, border `#E2E8F0`, destructive `#DC2626`. Font Atkinson Hyperlegible 400/700. No raw hex outside `theme.ts`.
- Touch targets at least 44×44dp. Every icon button has an `accessibilityLabel`.
- The ID No. is never stored, displayed or written to the seed JSON.
- Employment Status values, exactly: `Permanent`, `Casual`, `Co-terminous`, `Job Order`, `Contract of Service`, `Needs Review`.
- Office mapping exactly as in spec.md Assumptions (26 Offices).
- Names are stored trimmed, uppercase, with single spaces.
- Real employee names never go into `tests/fixtures/`.

## Review Focus

1. **Names with ñ, periods or hyphens** (`PEÑA`, `STA. MARIA`, `DE-LEON`). Search must still match "pena", "sta maria" and "de leon". Test in Task 5.
2. **A source row under no office header** (rows before the first header in the Permanent/Casual sheet belong to MO via the `OFFICE OF THE MAYOR` column header). A row that matches no header must go to the seed report, not be dropped. Test in Task 2.
3. **Killing the app during the first-launch seed.** A half-written seed must not leave a partial roster that later counts as seeded. The seed runs in one transaction, and the flag is set inside it. Test in Task 4.
4. **Very fast typing or pasting a long string** (200 characters). There must be no crash and no stale results, and the list shows "No employee found". Test in Task 5 (long query) and Task 7 (e2e paste).
5. **Suffix variants** `JR`, `JR.`, `SR.`, `II`, `III`, `IV` at the end of the last or middle name cell. Each moves to the suffix field. A last name that merely ends in those letters (`AGUINALDO`, no space) stays as is. Test in Task 2.

---

## File Structure

| Path | Responsibility |
|---|---|
| `package.json`, `app.json`, `tsconfig.json`, `jest.config.js`, `.husky/pre-commit` | Expo project, test runner, pre-commit gate |
| `scripts/seed/parse.ts` | Pure parsing: workbook rows → raw rows with office and status |
| `scripts/seed/names.ts` | `cleanName`, `splitSuffix`, `mapOffice` |
| `scripts/seed/build.ts` | CLI: reads `sample_data/`, writes `assets/seed/employees.json` and `docs/seed-report.md` |
| `scripts/seed/make-fixtures.ts` | One-off: copies the real workbooks with names replaced by fake ones |
| `src/types.ts` | `Employee`, `EmploymentStatus`, `SeedEmployee` |
| `src/db.ts` | Schema, `seedIfEmpty`, `listEmployees` |
| `src/search.ts` | `normalize`, `formatName`, `searchEmployees` |
| `src/theme.ts` | Tokens from MASTER.md |
| `app/_layout.tsx` | Font loading, DB init, Stack navigator |
| `app/index.tsx` | Search screen |
| `app/employee/[id].tsx` | Placeholder detail (Phase 1 replaces it) |
| `tests/` | Jest tests, `tests/fixtures/`, `tests/helpers/sqlite.ts` |
| `.maestro/` | `tests/e2e` equivalent for Maestro: `features/us-2-search.yaml`, `tracer.yaml` |

---

### Task 1: Scaffold the Expo app with test runner and pre-commit gate

**Files:**
- Create: the Expo project at the repo root from `npx create-expo-app@latest . --template blank-typescript` (move the existing docs aside if the CLI refuses a non-empty folder, then restore them).
- Create: `jest.config.js` (preset `jest-expo`), `.husky/pre-commit`
- Modify: `.gitignore` (add `node_modules/`, `.expo/`, and the seed output per the user's answer on committing it)

- [ ] **Step 1:** Install: `npx expo install expo-router expo-sqlite expo-font @expo-google-fonts/atkinson-hyperlegible react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar`, then `npm i -D jest jest-expo @types/jest exceljs tsx husky`.
- [ ] **Step 2:** Set `"main": "expo-router/entry"`, scripts `"test": "jest"`, `"typecheck": "tsc --noEmit"`, `"seed": "tsx scripts/seed/build.ts"`. In `app.json` set `"orientation": "portrait"`, `"userInterfaceStyle": "light"`, `"scheme": "lguemployees"`, plugins `["expo-router"]`.
- [ ] **Step 3:** `npx husky init`. `.husky/pre-commit` runs `npm run typecheck && npx jest --passWithNoTests`.
- [ ] **Step 4:** Verify: `npx jest --passWithNoTests` exits 0. `npx expo start` prints a QR code. Scanning it in Expo Go on the phone shows the blank app.
- [ ] **Step 5:** Commit `chore: scaffold Expo app with jest and pre-commit hook`.

### Task 2: Seed parser

**Files:**
- Create: `scripts/seed/names.ts`, `scripts/seed/parse.ts`, `scripts/seed/make-fixtures.ts`, `src/types.ts`
- Create: `tests/fixtures/jo-receiving.xlsx`, `tests/fixtures/perm-casual.xlsx` (output of make-fixtures)
- Test: `tests/seed/names.test.ts`, `tests/seed/parse.test.ts`

**Interfaces:**
- Produces (`src/types.ts`):
  - `type EmploymentStatus = 'Permanent' | 'Casual' | 'Co-terminous' | 'Job Order' | 'Contract of Service' | 'Needs Review'`
  - `type SeedEmployee = { lastName: string; firstName: string; middleName: string; suffix: string; office: string; status: EmploymentStatus; isHead: boolean }`
  - `type Employee = SeedEmployee & { id: number }`
- Produces (`names.ts`): `cleanName(s: unknown): string`, `splitSuffix(name: string): { name: string; suffix: string }`, `mapOffice(header: string): string | null`
- Produces (`parse.ts`): `type SeedProblem = { source: 'JO' | 'PC'; row: number; reason: string; cells: string[] }`. Also `parseJoReceiving(ws: ExcelJS.Worksheet): { employees: SeedEmployee[]; problems: SeedProblem[] }` and `parsePermCasual(ws: ExcelJS.Worksheet): { employees: SeedEmployee[]; problems: SeedProblem[] }`

Parsing rules (from the real files):
- A row is an **office header** when, after dropping empty cells, its first cell is non-numeric and `mapOffice` of that cell, or of any cell in the row, returns an Office. A non-numeric row that maps to no Office and is not a known title (`RECEIVING COPY…`, a month/date line, `NO.`, `LAST NAME`) becomes a `SeedProblem` with reason `unknown header`.
- **JO row:** drop empty cells, drop leading numeric cells (one or two counters), drop trailing numeric cells (ID No.). Three cells left = first, middle, last. Two = first, last, empty middle. Anything else = `SeedProblem` `unexpected columns`. Status `Job Order`.
- **Permanent/Casual row:** same dropping. Three cells left = last, first, middle. Status from the fill of the last-name cell: `FFFFFF00` → Permanent, theme 4 → Casual, `FF92D050` → Co-terminous, theme 5 → `Needs Review` + `isHead: true`, anything else → `Needs Review` + a `SeedProblem` `unknown color`. Rows before the first office header belong to MO. Stop at the `HEAD OF OFFICES/OIC` legend.
- A suspect name (a single letter, a digit, or an empty first or last name) is imported and also listed as a `SeedProblem` `suspect name`.

- [ ] **Step 1: Write `make-fixtures.ts` and run it.** It copies each real workbook, keeps 3 offices (JO: MAYORS OFFICE, SUB OFFICE/MO, MARKET/MTO; PC: rows before HRMO, RHU, the legend) and their fills, and replaces every name cell with `FAKE<n>` names. Plant one row of each kind: a two-name JO row, a JO row with two counters, a PC row with the suffix in the last name (`DELA CRUZ JR.`), a PC row with an unknown fill, a Head row, a name `PEÑA`, and a row under a made-up header `XYZ OFFICE`. Commit the two fixtures.
- [ ] **Step 2: Write failing tests.** Expected values come from counting the fixture by hand, not from running the parser:
  - `cleanName('  dela  cruz ')` → `'DELA CRUZ'`. `splitSuffix('SANTOS JR.')` → `{ name: 'SANTOS', suffix: 'JR.' }`. `splitSuffix('AGUINALDO')` → no suffix. `splitSuffix('REYES III')` → `III`.
  - `mapOffice` returns: `'MAYORS OFFICE '` → `MO`, `'SUB OFFICE/MO'` → `MO`, `'OFFICE OF THE MAYOR'` → `MO`, `'MARKET/MTO'` → `MTO`, `'RHU'` → `MHO`, `'MCR'` → `LCR`, `'MPDC'` → `MPDO`, `'ACCOUNTING OFFICE'` → `MACCO`, `'PNP'` → `PNP`, `'XYZ OFFICE'` → `null`.
  - `parseJoReceiving(fixture)`: the employee count per Office equals the hand count. The two-name row has an empty middle name. Every status is `Job Order`. The `XYZ OFFICE` rows are reported as problems.
  - `parsePermCasual(fixture)`: the pre-HRMO rows are MO. Each fill maps to its status. The Head row has `isHead: true` and `Needs Review`. The unknown-fill row is `Needs Review` plus a problem. `DELA CRUZ JR.` becomes last `DELA CRUZ`, suffix `JR.`. Nothing after the legend is imported.
  - No `SeedEmployee` has a property holding the ID No.
- [ ] **Step 3:** Run `npx jest tests/seed`. Expected: FAIL (modules missing).
- [ ] **Step 4:** Implement `names.ts` and `parse.ts` to the rules above.
- [ ] **Step 5:** Run `npx jest tests/seed`. Expected: PASS. Mutation check: map theme 4 to Permanent and confirm a test goes red, then revert.
- [ ] **Step 6:** Commit `feat(seed): parse receiving workbooks into employees`.

### Task 3: Build the seed and get the report approved

**Files:**
- Create: `scripts/seed/build.ts`
- Output: `assets/seed/employees.json`, `docs/seed-report.md`

**Interfaces:**
- Consumes: `parseJoReceiving`, `parsePermCasual` (Task 2)
- Produces: `assets/seed/employees.json`, a `SeedEmployee[]` sorted by last name, then first name

- [ ] **Step 1:** Implement `build.ts`. It reads `sample_data/JO  RECEIVING.xlsx` (first sheet) and `sample_data/PERMANENT AND CASUAL RECEIVING.xlsx` (sheet `RECEIVING COPY MAIN 2026`), writes the JSON, and writes the report. The report has: totals, a table of counts per Office × Employment Status, then every `SeedProblem` grouped by reason with its source row number and cells.
- [ ] **Step 2:** Run `npm run seed`. Expected: about 241 JO and 171 Permanent/Casual Employees. The report lists 22 Needs Review (14 Head, 8 unknown color) and the 9 two-name JO rows are not problems.
- [ ] **Step 3: STOP.** Show the user `docs/seed-report.md`. Fix the parser for anything they reject (each fix gets a Task 2 test first), then rerun. Continue only after the user approves the report.
- [ ] **Step 4:** Commit `feat(seed): build approved seed` (the JSON only if the user chose to commit it).

### Task 4: Database: one-time seed and listing

**Files:**
- Create: `src/db.ts`, `tests/helpers/sqlite.ts`
- Test: `tests/db.test.ts`

**Interfaces:**
- Consumes: `SeedEmployee`, `Employee` (Task 2)
- Produces: `type Db = Pick<SQLiteDatabase, 'execAsync' | 'runAsync' | 'getAllAsync' | 'getFirstAsync' | 'withTransactionAsync'>`, `migrate(db: Db): Promise<void>`, `seedIfEmpty(db: Db, seed: SeedEmployee[]): Promise<boolean>` (true when it seeded), `listEmployees(db: Db): Promise<Employee[]>` (sorted by last name, then first name)
- `tests/helpers/sqlite.ts` exports `openTestDb(): Db`, an in-memory `node:sqlite` `DatabaseSync` (built into Node 22.19, no dependency) wrapped to implement those five methods. It's a thin adapter. The SQL still runs for real.

Schema: `employees(id INTEGER PRIMARY KEY, last_name TEXT NOT NULL, first_name TEXT NOT NULL, middle_name TEXT NOT NULL DEFAULT '', suffix TEXT NOT NULL DEFAULT '', office TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN (<the six values>)), is_head INTEGER NOT NULL DEFAULT 0)` and `meta(key TEXT PRIMARY KEY, value TEXT)`.

- [ ] **Step 1: Failing tests:**
  - `seeds the roster on first launch`: after `seedIfEmpty(db, three)`, `listEmployees` returns 3 in last-name order and the call returns true.
  - `never seeds twice`: a second `seedIfEmpty` returns false and the count stays 3.
  - `does not re-seed after every Employee is deleted`: run `DELETE FROM employees`, then `seedIfEmpty` returns false and the count is 0.
  - `a failed seed leaves nothing behind`: a seed list whose 3rd item has status `'Bogus'` rejects. Afterwards the count is 0, `meta` has no `seeded` row, and a valid seed then succeeds.
- [ ] **Step 2:** `npx jest tests/db.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. `seedIfEmpty` checks `meta.seeded`, then inserts all rows and sets `seeded = '1'` inside one `withTransactionAsync`.
- [ ] **Step 4:** PASS. Mutation check: move the flag write outside the transaction and confirm `a failed seed leaves nothing behind` goes red.
- [ ] **Step 5:** Commit `feat(db): one-time seed into SQLite`.

### Task 5: Search logic

**Files:**
- Create: `src/search.ts`
- Test: `tests/search.test.ts`

**Interfaces:**
- Consumes: `Employee`
- Produces: `normalize(s: string): string` (lowercase, NFD with diacritics stripped so ñ→n, `.`, `-` and `,` become spaces, spaces collapsed, trimmed), `formatName(e: Employee): string` (`LAST, FIRST MIDDLE SUFFIX` with no stray spaces), `type Match = { employee: Employee; ranges: [number, number][] }` (ranges index into `formatName(employee)`), `searchEmployees(all: Employee[], query: string): Match[]`

- [ ] **Step 1: Failing tests** (fixture: 6 hand-written fake Employees, including `DELA CRUZ, JUAN`, `PEÑA, MARIA`, `STA. MARIA, ANA`, one with a suffix, and one with no middle name):
  - An empty query or a query of only spaces returns all 6 in input order with no ranges.
  - `'dela cruz juan'` and `'JUAN dela'` both return only `DELA CRUZ, JUAN`.
  - `'pena'` finds `PEÑA, MARIA`. `'sta maria'` finds `STA. MARIA, ANA`, plus `PEÑA, MARIA` because each word matches part of a name.
  - `'zzz'` returns `[]`. A 200-character query returns `[]` without throwing.
  - `formatName` with no middle name and no suffix gives `'LAST, FIRST'` exactly. With a suffix it gives `'DELA CRUZ, JUAN SANTOS JR.'`.
  - `ranges` for `'cruz'` on `DELA CRUZ, JUAN` equals `[[5, 9]]`.
  - **Speed:** over 412 generated fake Employees, 1,000 `searchEmployees` calls with varied 1–3 word queries average under 5 ms each in Node. This catches an accidental O(n²) or re-normalizing every name per keystroke. It misses device speed, which the visual pass times on the phone.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implement. Every query word must be a substring of the normalized `last first middle suffix`.
- [ ] **Step 4:** PASS. Mutation check: require words in order and confirm `'JUAN dela'` goes red.
- [ ] **Step 5:** Commit `feat: search employees by name`.

### Task 6: Search screen

**Files:**
- Create: `src/theme.ts`, `app/_layout.tsx`, `app/index.tsx`, `app/employee/[id].tsx`
- Test: `tests/search-screen.test.tsx` (jest-expo + @testing-library/react-native, added as a devDependency here)

**Interfaces:**
- Consumes: `migrate`, `seedIfEmpty`, `listEmployees` (Task 4), `searchEmployees`, `formatName` (Task 5), `assets/seed/employees.json` (Task 3)
- Produces: route `/employee/[id]`. Phase 1 replaces the placeholder screen behind it.

Screen per `pages/search.md`:
- `_layout.tsx` loads Atkinson Hyperlegible and opens the DB with `SQLiteProvider` (`databaseName="employees.db"`, `onInit` runs `migrate` and `seedIfEmpty`). Until fonts and DB are ready it shows a centered `ActivityIndicator` with the label "Loading employees". A DB failure shows "Couldn't load employees" and a Retry button.
- `index.tsx`: a pinned 48dp `TextInput` with `autoFocus`, `accessibilityLabel="Search employees"`, placeholder "Search by name", `autoCorrect={false}`, `autoCapitalize="none"`. Clear ✕ button `accessibilityLabel="Clear search"`, shown only with text. `FlatList` of rows: line 1 is `formatName` in bold 16sp with matched ranges in accent color + bold, plus a "Head" tag when `isHead`. Line 2 is `office · status`, 14sp muted. Minimum row height 56dp with a pressed state. Tapping a row pushes `/employee/[id]` (the stack keeps this screen mounted, so query and scroll persist). No match shows `No employee found for “<query>”`. The "Add employee" button is not rendered in Phase 0 (roadmap: Phase 3).
- `[id].tsx` placeholder: shows `formatName` and "Details coming soon", with a back header.

- [ ] **Step 1: Failing tests** (render `index.tsx` with an in-memory Employee list passed through a test wrapper):
  - With no text, all fixture names are visible in order.
  - Typing `juan` leaves only `DELA CRUZ, JUAN` visible, with no Enter pressed.
  - Typing `zzz` shows `No employee found for “zzz”`.
  - Pressing "Clear search" empties the box and shows every row again.
  - A Head Employee's row shows "Head".
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implement with `theme.ts` tokens only.
- [ ] **Step 4:** PASS. Mutation check: drop the filter call and confirm the `juan` test goes red.
- [ ] **Step 5:** Verify in Expo Go: the app opens with the keyboard up and every seeded Employee listed.
- [ ] **Step 6:** Commit `feat: search screen`.

### Task 7: Maestro E2E

**User setup before this task (the agent does not install system software):** install Java 17 and Maestro, add `%LOCALAPPDATA%\Android\Sdk\platform-tools` to PATH, then start an Android emulator with Expo Go installed, or connect the phone by USB with USB debugging on. Tell Claude when `adb devices` lists it.

**Files:**
- Create: `.maestro/tracer.yaml`, `.maestro/features/us-2-search.yaml`

- [ ] **Step 1: Tracer.** `openLink: exp://127.0.0.1:8081` (with `adb reverse tcp:8081 tcp:8081` on a phone). Then assert the search box `Search employees` is visible and one name from the approved seed (the first A–Z) is visible. Run `maestro test .maestro/tracer.yaml`. Expected: PASS.
- [ ] **Step 2: US-2 spec, e2e conditions only:** the app opens with search focused (`inputText` without tapping works). Typing a real seeded first name narrows the list to its matches. Tapping a result opens the detail placeholder, and back shows the same query text. "Clear search" restores the full list. Pasting a 200-character string shows "No employee found".
- [ ] **Step 3:** Run it, then mutation-check: break the filter and confirm red, then revert.
- [ ] **Step 4:** Commit `test(e2e): tracer and US-2 search`.

---

## Test scope

```
Feature: Phase 0 — Seed and search, US-1, US-2
Seams:
  US-1 integration (Jest + fixtures + real SQLite via node:sqlite): office mapping, status by fill, Head → Needs Review, suffix split, name cleaning, problems listed not dropped, no ID stored, seed runs once, never re-seeds after delete-all, failed seed rolls back. Catches: parser and seed-guard bugs. Misses: expo-sqlite on device differences.
  US-1 manual gate: seed report approved by the user, counts match the real files. Catches: wrong reading of real data. Misses: nothing automated.
  US-1 e2e (tracer): app on device shows a real seeded name on first launch. Catches: JSON bundling and expo-sqlite on device. Misses: count accuracy (integration covers it).
  US-2 integration (Jest): word order, case, ñ, punctuation, empty/space-only query, long query, highlight ranges, name format, speed < 5 ms/query in Node; component tests for filter-as-you-type, no-results text, clear, Head tag. Catches: logic and render bugs. Misses: real keyboard, focus, navigation, device speed.
  US-2 e2e (Maestro): opens focused, type narrows list, open result and back keeps query, clear, paste long string. Catches: real keyboard/focus/navigation. Misses: 100 ms on device (timed by hand in the visual pass).
Feature tests: unit and integration for scripts/seed, src/db, src/search, search screen; E2E for US-2 (US-1 via tracer)
Regression E2E: none, no DONE phases
System E2E: none (CW-1 is written by Phase 1)
Full E2E run: no, Phase 0 doesn't complete Part one
```
