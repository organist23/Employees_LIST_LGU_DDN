# Phase 5 — Export to Excel: test results

Branch `phase-5-export`. Driver: Jest (jest-expo, React Native Testing Library, expo-router/testing-library, real SQLite through node:sqlite) plus a manual checklist in Expo Go on the owner's phone (see `.claude/skills/e2e-testing/SKILL.md`).

## Phone checklist

Run with `npx expo start` on a trusted Wi-Fi, open in Expo Go. This build adds two Expo packages: if Expo Go shows an old screen or an error, close it fully and rescan. Phase 5 ends Part two, so this is the full run: US-9, then every earlier phase's lines. Export only reads. The earlier lines here only read too, and the add, edit and delete checks run on a `ZZTEST CW2` Employee that this checklist deletes. Answer each line pass or fail.

Counts in older checklists (412, GSO 61, Permanent 111…) were true on their run day. If you've added or deleted real Employees since, check the rule (the counts add up, the singular "1 Employee") and not the old number.

### US-9 Export to Excel

| # | Do | Expect | Result |
|---|---|---|---|
| 9.1 | Dashboard: write down the total. Scroll to the bottom | Under the status rows, an outlined `Export to Excel` button with a download icon | pass |
| 9.2 | Tap `Export to Excel` | The button briefly reads `Exporting…` with a spinner, then the Android share sheet opens | pass |
| 9.3 | In the share sheet, save to Files (or Drive) | The file is named `lgu-employees-2026-12-11.xlsx` (today's date). Back in the app the button reads `Export to Excel` again, with no message | pass |
| 9.4 | Open the saved file in Google Sheets or Excel on the phone | One sheet `Employees`. Header: Last Name, First Name, Middle Name, Suffix, Office, Employment Status, Head of Office | pass |
| 9.5 | Look at the last row number | Rows below the header = the total from 9.1 | pass |
| 9.6 | Scroll through | Sorted by Office (COA first), then last name. Head of Office reads `Yes` only for Heads. Empty middle names and suffixes are empty cells. A name with `Ñ` shows `Ñ` | pass |
| 9.7 | Tap `Export to Excel` again, then close the share sheet without saving | Back on the Dashboard with the button ready, no error | pass |
| 9.8 | Double-tap `Export to Excel` quickly | One share sheet. Close it | pass |

### Full run: earlier phases (read only)

| # | Do | Expect | Result |
|---|---|---|---|
| F.0 | Phase 0 lines 1.1–1.3, 2.1–2.11, V.1–V.4 | All pass as before | pass |
| F.1 | Phase 1 lines 4.1–4.8, 3.1–3.3, C.1, V.1–V.3 (skip R.1–R.4, a one-time Phase 1 rule check) | All pass as before. Offices and the detail screen now also show the Phase 3–4 buttons | pass |
| F.2 | Phase 2 lines 5.1–5.7, V.1–V.2 | All pass as before, with Export to Excel under the status rows | pass |
| F.3 | Phase 3b lines 10.1–10.2 and 10.9 on GSO and MO, closing each sheet without choosing | The button, the sheet with only that Office's Employees A–Z. Nothing changes | pass |
| F.4 | Phase 4 lines 8.2–8.4 on any Employee, pressing **Cancel** | The question with the full name, and the only-Head sentence for an only Head. Nothing changes | pass |

### CW-2 Maintain the roster (covers the Phase 3a, 3b and 4 writes)

| # | Do | Expect | Result |
|---|---|---|---|
| C.1 | `+` → `zztest cw2` / `alpha`, Office MO, status Casual → Save | Toast `Employee added` | pass |
| C.2 | Search `zztest`, open it → Edit → status Permanent → Save | Toast `Changes saved`, the detail shows Permanent | pass |
| C.3 | Offices → MO → `Set Head of Office` → `ZZTEST CW2, ALPHA` → Confirm | Toast `Head of Office updated`, `Head` tag on it. (MO had no Head, so no real Head changes) | pass |
| C.4 | Dashboard | The total is 9.1 plus 1 | pass |
| C.5 | Open `ZZTEST CW2, ALPHA` → Delete | The question ends with `MO will have no Head of Office.` → Delete. Toast `Employee deleted`. Search `zztest` finds nothing. Offices: MO shows `No Head of Office` again. The Dashboard total equals 9.1 | pass |
| C.6 | CW-1: Search a last name you know, open it | The detail shows Office (with full name) and Employment Status | pass |

### Visual pass (MASTER.md)

| # | Do | Expect | Result |
|---|---|---|---|
| V.1 | Dashboard bottom with the Export button, in normal and in `Exporting…` state | Outlined like Edit, easy to tap, Atkinson Hyperlegible font | pass |
| V.2 | Android Settings → Display size → largest, reopen the Dashboard | The button is readable and reachable by scrolling, nothing cut off (≈360dp check) | pass |

After this checklist no `ZZTEST` Employee is left on the phone.

## Automated suite

`npx jest`, 2026-12-11:

```
Test Suites: 18 passed, 18 total
Tests:       145 passed, 145 total
```

`npx tsc --noEmit`: clean. Mutation checks, each turned a test red:
- Dropping the double-tap ref turned "a double tap exports once" red.
- Swallowing the share error turned "a failed export says so" red.

The "Exporting…" label is checked on the phone (9.2), not in Jest: holding the press mid-flight broke the act state of later tests.

## Test scope

As planned. Full E2E run: yes, Phase 5 completes Part two and the diff adds dependencies (`xlsx` 0.20.3 from cdn.sheetjs.com with a sha512 lock hash, `expo-file-system`, `expo-sharing`). Phase 0–4 lines rerun on the phone read-only (F.0–F.4). CW-1 (C.6) and CW-2 (C.1–C.5) on a `ZZTEST CW2` Employee, deleted at the end. `npm audit`: the same 20 moderate findings as before (minimatch via expo and jest), none from the new packages.

## Reviews

| Pass | Result |
|---|---|
| Whole-branch review (fresh reviewer, opus) | Ready to merge. No Critical or Important. Android bundle builds with `xlsx.mjs`. 1 minor deferred: the file is built before "Exporting…" paints (tens of ms at this roster size) |
| `/ponytail-review` | Looks good. Ship |
| `/code-review` | (1) Nit: Office sort uses `<` while the Offices tab uses `localeCompare`. Not fixed: Office abbreviations are `A-Z0-9` only, where both give the same order. (2) Pre-existing: `Ñ` sorts after `Z` inside an Office (BINARY collation), a separate fix task |
| `/security-review` | No findings. Names starting with `=`, `+`, `-`, `@` are written as text cells with no formula. The file name has no user input. The lockfile pins the CDN tarball by hash, and the known SheetJS advisories are parser-side and fixed before 0.20.3 |
| UI review | MASTER.md tokens only (outlined like Edit). Phone visual pass V.1–V.2 |

## Spec coverage

| Condition | Test |
|---|---|
| US-9 `.xlsx` named `lgu-employees-YYYY-MM-DD.xlsx`, one row per Employee, the 7 columns | `tests/exportRoster.test.ts` "export rows have the header…", "the file name uses the local date", `tests/dashboard-screen.test.tsx` "Export to Excel writes the dated file…", checklist 9.3–9.5 |
| US-9 opens the share sheet | "Export to Excel writes the dated file…" (URI and MIME type), checklist 9.2–9.3 |
| US-9 sorted by Office, then last name, row count = Dashboard total | "export rows have the header…", the 6-row file in the screen test, checklist 9.5–9.6 |
| US-9 Head of Office `Yes` or empty | "export rows have the header…", checklist 9.6 |
| US-9 button under the counts, "Exporting…", can't tap again | "a double tap exports once", checklist 9.1, 9.2, 9.8 |
| US-9 closing the share sheet shows nothing | checklist 9.7 |
| US-9 rejects: silent failure, "Couldn't export. Try again." | "a failed export says so" |
| Names with `Ñ` and an empty roster | "the xlsx file holds the rows as written, Ñ included", "an empty roster exports only the header", checklist 9.6 |
