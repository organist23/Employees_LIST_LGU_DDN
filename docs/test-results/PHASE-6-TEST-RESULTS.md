# Phase 6 — Installed APK: test results

Branch `phase-6-apk`. Driver: Jest (node, real SheetJS files, the scripts run as child processes) plus a manual checklist on the owner's phone with the APK from EAS (`npm run build:apk`, preview profile). Built from `lgu-employees-2026-12-11.xlsx`: 412 Employees, 14 Heads of Office (Permanent 111, Casual 34, Co-terminous 5, Job Order 241, Contract of Service 0, Needs Review 21).

## Phone checklist

Keep Expo Go installed. Its data is the fallback. Answer each line pass or fail.

### US-11 Install the app on the phone

| # | Do | Expect | Result |
|---|---|---|---|
| 11.1 | Open the EAS link on the phone, download, install (allow installs from the browser if asked) | `LGU Employees` installs with the app icon, next to Expo Go | pass |
| 11.2 | Turn off the PC (or stop `npx expo start`), put the phone in airplane mode, open `LGU Employees` | It opens on the Dashboard, no error, no Expo Go | pass |
| 11.3 | Dashboard | Total 412. Permanent 111, Casual 34, Co-terminous 5, Job Order 241, Contract of Service 0, Needs Review 21 | pass |
| 11.4 | Offices, then GSO, HRMO and 2 other Offices | The same Offices show `No Head of Office` as in Expo Go, and each checked Office has the same Head of Office (14 Heads in all) | pass |

### Full run in the APK (read only, still in airplane mode)

| # | Do | Expect | Result |
|---|---|---|---|
| F.1 | Search a few last names, including one with `Ñ`; open one | Results as in Expo Go, `Ñ` among the N names; the detail shows Office (with full name), Employment Status, Edit and Delete | pass |
| F.2 | Offices → GSO; Dashboard → Job Order | A–Z lists, Heads first in the Office list | pass |
| F.3 | Offices → MO → `Set Head of Office` → look, Close | The sheet lists only MO's Employees. Nothing changes | pass |
| F.4 | Dashboard → Export to Excel → save to Files | The share sheet opens, the file has 412 rows | pass |

### CW-2 in the APK, and a later build keeps the data

| # | Do | Expect | Result |
|---|---|---|---|
| C.1 | `+` → `zztest cw2` / `alpha`, Office MO, Casual → Save | Toast `Employee added`, Dashboard total 413 | pass |
| C.2 | Search `zztest`, open → Edit → Permanent → Save | Toast `Changes saved` | pass |
| C.3 | Tell Claude. Claude asks you to run `npm run build:apk` a second time; install that APK over the first one (Android says "update") | It installs as an update, not a second app | pass |
| C.4 | Open the app | `ZZTEST CW2, ALPHA` is still there as Permanent; total 413 | pass |
| C.5 | Open `ZZTEST CW2, ALPHA` → Delete → Delete | Toast `Employee deleted`; total 412; search `zztest` finds nothing | pass |

### Visual

| # | Do | Expect | Result |
|---|---|---|---|
| V.1 | Home screen and app drawer | The app icon and the name `LGU Employees` look right | pass |
| V.2 | Any screen | Same fonts and colors as in Expo Go (Atkinson Hyperlegible) | pass |

After this checklist no `ZZTEST` Employee is left on the phone.

## Automated suite

`npx jest`, 2026-12-15:

```
Test Suites: 20 passed, 20 total
Tests:       154 passed, 154 total
```

`tsc --noEmit`: clean (pre-commit hook). Mutation checks, each turned a test red:
- Dropping the Employment Status check in `parseExport`.
- Dropping the "no Employees" check.
- Dropping the hash compare in `check-seed.mjs`.

The converter ran once on a fake export and once on `lgu-employees-2026-12-11.xlsx`. The real receiving files of 2026-12-15 (`(1)` copies) were compared with that export: same 412 Employees, no Office, Employment Status or Head of Office changes.

## Test scope

As planned, plus `tests/seed/checkSeed.test.ts` from the final review fix. Full E2E run in the APK: US-11 (11.1–11.4), read-only lines for US-2–US-5, US-9, US-10 (F.1–F.4), CW-2 with the over-install (C.1–C.5), visual (V.1–V.2). CW-1 covered by F.1.

## Reviews

| Pass | Result |
|---|---|
| Whole-branch review (fresh reviewer, opus) | Ready to merge with fixes. Important: (1) a build could ship the original 412-row seed without warning. Fixed in `d706165`: `seed:from-export` writes a sha256 marker and `build:apk` builds only that seed (`tests/seed/checkSeed.test.ts`, red without the hash compare). (2) Added Office full names cannot be re-added in the APK. The owner added none; the roadmap line was corrected (`10c5ce7`). Minors deferred: `.easignore` copies `.gitignore` and can drift; untested refusals (empty Office, a Head value other than Yes); a stray blank line in `src/exportRoster.ts`; the EAS project id was committed after setup (`1769032`) |
| `/ponytail-review` | Looks good. Ship |
| `/code-review` | 5 nits, none fixed: an Office outside the 26 is accepted (none added); the conversion date is UTC; `.easignore` drift (as above); `EXPORT_HEADER` is a mutable array; checker tests leave temp folders |
| `/security-review` | No findings. Rows are read as arrays (`header: 1`), cells allowlisted and written with `JSON.stringify`, seeded with bound parameters. `.easignore` keeps keystores, env files, `sample_data` and the seed report out. `projectId` is a public identifier. The seed and marker are git-ignored |

## Spec coverage

| Condition | Test |
|---|---|
| US-11 installs from the EAS link, opens with the PC off and in airplane mode | checklist 11.1–11.2 |
| US-11 roster equals the export: total, Heads, Employment Statuses | `tests/seed/fromExport.test.ts` "an export converts back into the same Employees", checklist 11.3–11.4 |
| US-11 a later build installs over it and keeps the data | checklist C.3–C.4 |
| US-11 rejects: a real name committed | `.gitignore` (seed, marker, `sample_data`), security review (4) |
| US-11 rejects: an empty roster | "an export with no Employees is refused", `tests/seed/checkSeed.test.ts` (empty or stale seed refused) |
| US-11 rejects: unknown Employment Status or empty last name stops and names the row | "a row with an unknown Employment Status stops the conversion and names the row", "a row with an empty last name stops the conversion" |
