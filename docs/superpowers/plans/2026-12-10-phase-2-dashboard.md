# Phase 2 — Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Dashboard tab shows the total Employee count and a count per Employment Status, and each status opens its Employees A–Z.

**Architecture:** Same pattern as Phase 1: a pure function over the in-memory roster (`useEmployees()`), a third tab in `(tabs)/_layout.tsx`, and one pushed screen `status/[status]`. No SQL, no schema change.

**Tech Stack:** Expo SDK 58 in Expo Go, expo-router 58, React Native 0.88, Ionicons, Jest (jest-expo) with RNTL v14 and `expo-router/testing-library`.

**Spec:** `spec.md` (US-5). Decided 2026-12-10: Search stays the first tab, and the Dashboard has no search box (owner's answer to the Dashboard-search question). Design: `design-system/lgu-employee-inventory/MASTER.md`.

## Global Constraints

- Phase 1 conventions (roadmap): new tab = one `Tabs.Screen`. Rows reuse `EmployeeRow`. A new screen is added once to `screens` in `tests/helpers/router.tsx`.
- Colors, spacing, fonts only from `src/theme.ts`. Rows at least 56dp with a pressed state. Text at least 14sp.
- Employment Status values and order exactly as `STATUSES` in `src/types.ts`.
- No Export button (Phase 5), no Add button (Phase 3). No search box on the Dashboard.
- RNTL v14 calls are awaited. No real names in tests or the checklist.

## Review Focus

1. **A status with 0 Employees** (Contract of Service has 0 in the seed). It shows `0` and still opens, showing `No Employees with this status`. Test in Tasks 1 and 2.
2. **Status names with spaces** (`Job Order`, `Contract of Service`) in the route. Pushed with `encodeURIComponent`, read back decoded. Test in Task 2.
3. **An unknown status in a link** (`/status/Foo`). Shows `No Employees with this status`, no crash. Test in Task 2.
4. **Totals after a roster change.** Counts and the total follow the roster without a restart. Test in Task 2.
5. **Large counts at ≈360dp** (`241` next to `Contract of Service`). Nothing wraps under the count. Checklist V.2.

---

### Task 1: Status counts

**Files:** Create `src/status.ts`, `tests/status.test.ts`.

**Interfaces:**
- Produces: `export function statusCounts(roster: Employee[]): { status: EmploymentStatus; count: number }[]`. One entry per value in `STATUSES`, in `STATUSES` order, including 0.

- [ ] **Step 1: Failing tests:**
  - `counts every Employment Status, zeros included, in the fixed order`: roster with 2 Permanent, 1 Job Order, 1 Needs Review → `[['Permanent',2],['Casual',0],['Co-terminous',0],['Job Order',1],['Contract of Service',0],['Needs Review',1]]`.
  - `the status counts add up to the total`: sum equals roster length.
  - `an empty roster has every status at 0`.
- [ ] **Step 2:** `npx jest tests/status.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npx jest` → pass. Mutation check: skip zero entries, and confirm red.
- [ ] **Step 5:** Commit `feat: count Employees per Employment Status`.

### Task 2: Dashboard tab and status list

**Files:** Create `src/app/(tabs)/dashboard.tsx`, `src/app/status/[status].tsx`, `tests/dashboard-screen.test.tsx`. Modify `src/app/(tabs)/_layout.tsx`, `tests/helpers/router.tsx`.

**Interfaces:**
- Consumes: `statusCounts` (Task 1), `EmployeeRow`, `useEmployees`.
- Produces: route `/status/<encoded status>`, a `Dashboard` tab.

Layout:
- Tab: third, title `Dashboard`, Ionicons `stats-chart`, header shown.
- Dashboard (`FlatList`, background): header block, a card (`color.card`, radius 12, 1dp `color.border`, `space.lg` padding, `space.md` margin) with the total `font.bold` 32 foreground and the label `Employees` `font.regular` 16 mutedForeground (`accessibilityLabel` `<n> Employees in total`). Then the status rows, styled like the Offices rows: status `font.bold` 16, count `font.bold` 16 right-aligned (zero counts in mutedForeground), `chevron-forward`, `accessibilityRole="button"`, `accessibilityLabel` `<status>, <n>`. Press → `router.push('/status/' + encodeURIComponent(status))`.
- Status list: `<Stack.Screen options={{ title: status }} />`. `FlatList` of `EmployeeRow` with `meta={office}`, roster order (A–Z). Empty: `No Employees with this status`.

- [ ] **Step 1: Failing tests** (`renderApp`, screens map gains `'(tabs)/dashboard'` and `'status/[status]'`):
  - `shows the total and every Employment Status count, zeros included`: total `5`, each `STATUSES` label visible, `Contract of Service, 0` label present.
  - `tapping a status lists its Employees A–Z`: press `Job Order, 2` → names in roster order, Office shown.
  - `a status with 0 Employees opens an empty list`: `/status/Contract%20of%20Service` → `No Employees with this status`.
  - `an unknown status shows the empty list`: `/status/Foo` → same text.
  - `tapping an Employee in a status list opens their details`: route `/employee/<id>`.
  - `counts follow the roster without a restart`: direct render of `Dashboard` in `EmployeesContext`, rerender with one more Job Order → total and `Job Order` count change.
  - In `tests/layout.test.tsx`: `the Dashboard tab opens from the tab bar` → press `/^Dashboard, tab/` → `1 Employees in total` label (single seeded row).
- [ ] **Step 2:** `npx jest` → new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npx jest`, `npm run typecheck` → pass. Mutation check: drop `encodeURIComponent`, hide zero rows, and confirm red.
- [ ] **Step 5:** Commit `feat: Dashboard with counts per Employment Status`.

---

## Test scope

```
Feature: Phase 2 — Dashboard, US-5
Seams:
  US-5 integration (Jest): counts per status in fixed order with zeros, sum = total, tap status → A–Z list, zero/unknown status empty state, encoded route, tap Employee → detail, roster change updates counts. Catches: counting, routing, render bugs. Misses: tab bar on device, look.
  US-5 e2e (phone checklist): Dashboard tab shows 412 and the seed counts (Permanent 111, Casual 34, Co-terminous 5, Job Order 241, Contract of Service 0, Needs Review 21), tap a status → list → detail → back, look at 412dp and ≈360dp. Catches: real data, tab bar, layout. Misses: adds/edits/deletes (integration covers refresh).
Feature tests: unit for src/status.ts, screen tests for Dashboard and status list; phone checklist for US-5
Regression E2E: Phase 1 US-4 tab-bar lines (TabsLayout changed) and Phase 0 US-2 open-focused line
System E2E: CW-1 rerun (part of the full run)
Full E2E run: yes, Phase 2 completes Part one. The owner reruns every checklist line of US-1 to US-5 and CW-1.
```
