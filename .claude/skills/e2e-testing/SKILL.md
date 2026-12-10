---
name: e2e-testing
description: Use when a change to the LGU Employee Inventory app has to be proven in the real app — the step 8 E2E pass, the visual pass, "test this on the phone", or anything that checks behavior in Expo Go. Covers the manual phone checklist and keeping the owner's real data safe.
---

# End-to-end testing in Expo Go on the owner's phone

> Used during `feature-workflow` step 8 (Real-world E2E).

There is no automated UI driver (decided 2026-12-10: the PC has 3 GB free disk
and 8 GB RAM, so no emulator, Maestro or Java). Behavior is covered in two layers:

| Layer | What it proves | Who runs it |
|---|---|---|
| Jest (`npx jest`): parsing, DB, search, and screen tests with React Native Testing Library | logic, rendering, states, validation | Claude, every commit (pre-commit hook) |
| Manual checklist in Expo Go on the owner's phone | real keyboard, focus, navigation, fonts, speed, look | the owner, at step 8 |

So every condition the Test scope tags `e2e` must be one checklist line. Push
everything else down to Jest.

## The phone is production

The owner's Expo Go holds the real roster and every edit since the seed.

- Claude never runs anything against the phone (no adb, no data reset).
- Phases 0–2 are read-only, so their checklists change no data.
- From Phase 3 on, a checklist that adds an Employee names it `ZZTEST <story>`
  (for example `ZZTEST US-6`), and its last line deletes that Employee and
  confirms search for `zztest` shows "No employee found".
- Never ask the owner to clear Expo Go data or reinstall the app. That wipes the
  real roster and edits.

## Setup

1. `npm run seed` builds the git-ignored `assets/seed/employees.json`.
2. `npx expo start`, then the owner scans the QR code in Expo Go. The phone and
   PC must be on the same trusted Wi-Fi (home network or the phone's own hotspot).
   **Never `--tunnel`, and never on shared office Wi-Fi:** the dev server sends the whole
   roster, with no login, to anyone who can reach it. Stop the server (`Ctrl+C`) when done.
3. First launch seeds the database. Later launches never re-seed.

## Writing the checklist (Claude)

Write it at the top of `docs/test-results/PHASE-<N>-TEST-RESULTS.md`:

- One section per story the phase covers, `US-<n>`, with one numbered line per
  `e2e` condition: the action and the expected result. For example:
  `2.3 Type "dela cruz" → only Employees whose names contain DELA and CRUZ remain, highlighted.`
- Hand-derive expected values from the approved `docs/seed-report.md`. Refer to
  a real Employee as "the first Employee in the A–Z list" or by a count. Never
  write a real name into the file: the repo is public.
- The visual pass is part of the checklist: each changed screen against
  `design-system/lgu-employee-inventory/MASTER.md` (and `pages/` overrides), at the
  phone's width. Add one 360dp check using Android Settings → Display size → largest.
- Timing conditions (US-2: 100 ms per keystroke) are a line the owner judges:
  "results change with each letter, no visible lag".

## During the pass (owner)

- Answer each line pass or fail, with what you saw on a fail.
- Screenshots: send them to Claude in chat if useful. They are not committed
  (real names, public repo), so no screenshot baselines exist.

## After the pass (Claude)

- Record each line's result in the results file. A fail goes to
  `superpowers:systematic-debugging`, then a Jest test that reproduces it, then the fix.
- A fail that Jest cannot reproduce stays a checklist line rerun after the fix.
- Step 8's `BLOCKED` rule applies until every line passes and the owner approves the screens.

## Common mistakes

| Symptom | Cause |
|---|---|
| Expo Go shows `Unable to connect` | phone and PC on different networks, or the QR code shows a `172.` address. Join both to the same trusted Wi-Fi and run `npx expo start --lan`. Never `--tunnel` |
| Phone still shows an old screen after a code change | Expo Go kept the old bundle in memory. Close Expo Go fully, rescan, or press `r` in the server terminal |
| The roster appears twice or edits vanish | someone cleared Expo Go data or the seed guard broke. Stop and report |
| A real name in a commit | a name was written into the results file or a screenshot was added. Use positions and counts instead |
| `ZZTEST` Employees left on the phone | a checklist missed its delete line. Search `zztest` and delete them |
