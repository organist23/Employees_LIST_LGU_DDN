# Phase 5 — Export to Excel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Change note (approved 2026-12-11, commit `fafb28e`):**
> - US-9: the Head of Office column reads `Yes` or is empty. The "Export to Excel" button sits under the status counts and reads "Exporting…" while it works. Closing the share sheet shows nothing. A failure shows "Couldn't export. Try again."
> - The file is built with SheetJS 0.20.3 installed from SheetJS's CDN tarball, because npm's `xlsx` 0.18.5 has known flaws. Writing uses `expo-file-system` and `expo-sharing`.
> - Phase 5 ends Part two, so the phone checklist reruns every earlier phase's lines.

**Goal:** One tap on the Dashboard turns the whole roster into `lgu-employees-YYYY-MM-DD.xlsx` and opens the Android share sheet.

**Architecture:**
- `src/exportRoster.ts` holds three pure functions:
  - the rows, which are the header plus one row per Employee sorted by Office, then last name;
  - the file name, from the phone's local date;
  - the `.xlsx` bytes, through SheetJS.
- It also holds one side-effect function that writes the bytes to the app's cache folder and opens the share sheet.
- The Dashboard calls it with the roster it already shows, so the row count always equals the total on screen. Export reads no database and writes no data.

**Tech Stack:** Expo SDK 58 in Expo Go, SheetJS `xlsx` 0.20.3, `expo-file-system`, `expo-sharing`.

**Spec:** `spec.md` US-9. Design: `design-system/lgu-employee-inventory/MASTER.md`.

## Global Constraints

- File name: `lgu-employees-YYYY-MM-DD.xlsx`, using the phone's local date.
- Header row, exactly: `Last Name`, `First Name`, `Middle Name`, `Suffix`, `Office`, `Employment Status`, `Head of Office`.
- The Head of Office column holds `Yes` or is empty. An empty middle name or suffix is an empty cell, never `undefined`.
- Copy: "Export to Excel", "Exporting…", "Couldn't export. Try again."
- MIME type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
- Dependencies come from `npx expo install` (Expo packages) and the pinned SheetJS tarball URL. Nothing else is added.
- Never commit real employee names.

## Review Focus

1. Names with `Ñ` survive the round trip into the file. This is covered by a Task 1 test with `PEÑA`.
2. An empty roster exports just the header row, with no crash. This is covered by a Task 1 test.
3. Near midnight, the file name uses the local date, not UTC. A Task 1 test builds the date from local parts.
4. A double tap on the button shares once. This is covered by a Task 2 test.
5. Within an Office, rows keep the roster's A–Z order. That means the known pre-existing `Ñ` ordering (BINARY collation, `Ñ` after `Z`) carries into the file. This is not fixed here, because it is a separate fix task already reported.

---

### Task 1: Dependencies and building the file

**Files:**
- Modify: `package.json` and `package-lock.json`.
- Create: `src/exportRoster.ts`.
- Test: create `tests/exportRoster.test.ts`.

**Interfaces:** Produces:
- `exportRows(roster: Employee[]): string[][]`
- `exportFileName(now: Date): string`
- `buildXlsx(rows: string[][]): Uint8Array`

- [ ] **Step 1: Install** `npm install https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` and `npx expo install expo-file-system expo-sharing`. Then:
  - Confirm that `package-lock.json` pins the tarball with an `integrity` hash.
  - Run `npm audit --omit=dev`. It must report no new findings from these three packages.
  - Read the installed `expo-file-system` README or types to confirm the `File` and `Paths` API that Task 2 uses.
- [ ] **Step 2: Write the failing tests:**
  - `'export rows have the header, then every Employee by Office and last name'`. The roster in A–Z order is BRAVO (MO), CHARLIE (GSO, Head, suffix `JR.`), DELTA (GSO). The expected rows, hand-written:
    - the header
    - `['CHARLIE','ALFA','','JR.','GSO','Permanent','Yes']`
    - `['DELTA',…,'GSO',…,'']`
    - `['BRAVO',…,'MO',…,'']`
  - `'an empty roster exports only the header'`.
  - `'the file name uses the local date'`: `exportFileName(new Date(2026, 0, 5, 23, 59))` is `'lgu-employees-2026-01-05.xlsx'`.
  - `'the xlsx file holds the rows as written, Ñ included'`: `buildXlsx` on a header plus `['PEÑA','ALFA','','','GSO','Casual','']`. Read it back with `XLSX.read(bytes, { type: 'array' })` and `sheet_to_json(…, { header: 1, defval: '' })`. It must equal the input.
- [ ] **Step 3: Run** `npx jest tests/exportRoster.test.ts`. Expected: FAIL, the module is missing.
- [ ] **Step 4: Implement** the three functions:
  - Sort a copy with a stable comparison on `office` only, which keeps the roster's A–Z order inside each Office.
  - Build the file with `XLSX.utils.aoa_to_sheet`, then `book_new` and `book_append_sheet(wb, ws, 'Employees')`, then `XLSX.write(wb, { type: 'array', bookType: 'xlsx' })` wrapped in `new Uint8Array`.
- [ ] **Step 5: Run** the tests. Expected: PASS. Mutation check: sort by last name only and confirm the rows test goes red.
- [ ] **Step 6: Commit** `feat: build the roster export file`.

### Task 2: Export to Excel on the Dashboard

**Files:**
- Modify: `src/exportRoster.ts`, adding `shareRoster`.
- Modify: `src/app/(tabs)/dashboard.tsx`.
- Test: `tests/dashboard-screen.test.tsx`. It mocks `expo-file-system` (`File`, `Paths`) and `expo-sharing` (`shareAsync`) at the native boundary.

**Interfaces:** Produces `shareRoster(roster: Employee[], now?: Date): Promise<void>`. It writes `buildXlsx(exportRows(roster))` to `new File(Paths.cache, exportFileName(now))`, overwriting a file of the same name. Then it calls `shareAsync(file.uri, { mimeType, dialogTitle: 'Export to Excel' })`. If the installed API differs from this, ledger a ruling.

**UI:** `ListFooterComponent` holds, in a padded footer:
- an outlined button, the same look as Edit, with the `download-outline` icon and "Export to Excel";
- while working, an `ActivityIndicator` and "Exporting…", with `disabled` and `accessibilityState={{ busy: true, disabled: true }}`;
- a ref guard against double taps;
- on failure, "Couldn't export. Try again." in `color.destructive`. It is cleared when the next export starts.

- [ ] **Step 1: Write the failing tests:**
  - `'Export to Excel writes the dated file with every Employee and opens the share sheet'`:
    - Press "Export to Excel" with the 5-Employee roster.
    - The mock `File` is created with a name matching `/^lgu-employees-\d{4}-\d{2}-\d{2}\.xlsx$/`.
    - The bytes it was given read back as 6 rows.
    - `shareAsync` is called once with that uri and the xlsx MIME type.
  - `'while exporting the button reads Exporting… and a second tap does nothing'`:
    - `shareAsync` returns a promise the test resolves later.
    - "Exporting…" shows. Press again, and `shareAsync` has still been called once.
    - Resolve it: "Export to Excel" is back, with no message.
  - `'a failed export says so'`: `shareAsync` rejects. "Couldn't export. Try again." shows, and the button is usable again.
- [ ] **Step 2: Run** `npx jest tests/dashboard-screen.test.tsx`. Expected: FAIL, the button is missing.
- [ ] **Step 3: Implement** as described under UI.
- [ ] **Step 4: Run** the file and the whole suite. Expected: PASS. Mutation checks:
  - Drop the guard: the double-tap test goes red.
  - Swallow the error: the failure test goes red.
- [ ] **Step 5: Commit** `feat: export the roster to Excel from the Dashboard`.

---

## Test scope

```
Feature: Phase 5 — Export to Excel, US-9
Seams: US-9 e2e: happy path (tap → Exporting… → share sheet → save to Files/Drive → open in Sheets/Excel: header, row count = Dashboard total, Office then last name, Yes column, Ñ shown) (catches: real file write, real share sheet, real Excel/Sheets reading the file, look at 360dp; misses: the failure path) | integration: rows, order, Yes column, empty roster, file name from local date, xlsx round trip with Ñ, Exporting… state and double tap, failure message (catches: every rule in Jest; misses: native file and share behavior)
Feature tests: unit for src/exportRoster.ts, screen tests for the Dashboard; phone checklist for US-9
Regression E2E: Phase 2 US-5 (Dashboard in its Shipped as gains the footer button): rerun Phase 2 lines
System E2E: CW-1 and CW-2 rerun (Jest and phone), as part of the full run
Full E2E run: yes, Phase 5 completes Part two, and the diff adds dependencies
```

**Phone checklist data safety.** Export only reads the roster. The full rerun uses the read-only lines of Phases 0–2 and 3b's read lines. The write checks of Phases 3a, 3b and 4 are covered by CW-2 on the phone (add, edit, delete a `ZZTEST CW2`), so no real Employee changes.
