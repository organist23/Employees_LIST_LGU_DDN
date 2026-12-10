# Roadmap

## Part one — Find any Employee

### Phase 0 — Seed and search NEXT

Search is the app's main purpose, and it proves the whole stack: Excel → seed report → SQLite on the phone → instant search.
Covers US-1, US-2.

- Approved seed report, with the roster loaded on first launch
- Search tab opens focused, filters by name as you type, shows Office and Employment Status

**Done when:** the app on an Android phone holds exactly the approved seed report's Employees, and the US-2 criteria pass, including 100 ms per keystroke.

Deliberately not built, and why: tapping a result opens only a placeholder screen, because Phase 1 owns the detail screen. Offices tab, Dashboard and "Add employee" buttons are not shown, because Phases 1–3 own them.

### Phase 1 — Employee detail and Offices LATER

Covers US-3, US-4.

- Tapping a result opens the Employee's details
- Offices tab lists Offices with counts and each Office's Employees

**Done when:** US-3 and US-4 pass, and the CW-1 system spec (seed → search → detail) passes.

Deliberately not built, and why: Edit and Delete on the detail screen, because Phases 3–4 own them.

### Phase 2 — Dashboard LATER

Covers US-5.

- Dashboard tab with the total and a count per Employment Status, each opening its list

## Part two — Maintain the roster

### Phase 3 — Add and edit Employees LATER

Covers US-6, US-7.

- Add form from "+" and from no-results
- Edit from the detail screen, with the duplicate-name warning

### Phase 4 — Delete Employees LATER

Covers US-8.

- Delete with confirmation from the detail screen

**Done when:** US-8 passes, and the CW-2 system spec (add → search → edit → dashboard → delete) passes.

### Phase 5 — Export to Excel LATER

Covers US-9.

- Export all Employees to `.xlsx` through the share sheet
