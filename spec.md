# Spec: LGU Employee Inventory

## Goal
A personal offline Android app that holds the LGU's current roster of about 410 Employees, seeded once from the receiving files. It finds any Employee by name as you type and shows their Office and Employment Status. It lists Employees by Office, counts them per Employment Status on a dashboard, and lets you add, edit, delete and export them.

## Assumptions
- One user, the owner, on one Android phone. No login, no PIN, no network.
- Expo React Native app. Data is stored in SQLite on the device. The app is installed on the phone as an APK built with EAS, and developed in Expo Go, so it uses only libraries Expo Go includes. No custom native modules. (Changed 2026-12-11: was "runs in Expo Go".)
- Seed sources, current rosters only:
  - `sample_data/JO  RECEIVING.xlsx` (Dec 16–31, 2026, 241 rows). Every row is Job Order.
  - `sample_data/PERMANENT AND CASUAL RECEIVING.xlsx`, sheet "RECEIVING COPY MAIN 2026" (Nov 2026, 171 rows). Employment Status comes from the row fill color: yellow `FFFFFF00` = Permanent, theme 4 tint 0.4 = Casual, green `FF92D050` = Co-terminous, theme 5 = Head of Office with status Needs Review. Any other color = Needs Review.
  - `LIST OF EMPLOYEES (JO,COS) JAN 2026.xlsx` is not used.
- The ID No. column in the source files is not imported. The app never stores or shows it.
- An Employee record holds: last name, first name, middle name, suffix, Office, Employment Status, Head of Office (yes/no). Names are stored in uppercase.
- Employment Status values: Permanent, Casual, Co-terminous, Job Order, Contract of Service, Needs Review.
- Office list (26). Each Office has an abbreviation and a full name (table below). Source headers map as follows:
  - MO ← `MAYORS OFFICE`, `SUB OFFICE/MO`, `OFFICE OF THE MAYOR`
  - MTO ← `MTO`, `MARKET/MTO`, `SLAUGHTER/MTO`
  - MPDO ← `MPDO`, `MPDC`
  - MHO ← `MHO`, `RHU`
  - LCR ← `LCR`, `MCR`
  - MACCO ← `MACCO`, `ACCOUNTING OFFICE`
  - One-to-one: HRMO, PESO, TOURISM, MENRO, MASSO, MBO, SB, MCDO, LYDO, GSO, MAGRO, MSWDO, MDRRMO, MEO, DTI, DAR, DILG, COA, PNP, COMELEC
- Office full names (approved 2026-12-10):

  | Abbr. | Full name |
  |---|---|
  | MO | Office of the Mayor |
  | SB | Sangguniang Bayan |
  | GSO | General Services Office |
  | MDRRMO | Municipal Disaster Risk Reduction and Management Office |
  | MSWDO | Municipal Social Welfare and Development Office |
  | MCDO | Municipal Cooperative Development Office |
  | MAGRO | Municipal Agriculture Office |
  | MPDO | Municipal Planning and Development Office |
  | MENRO | Municipal Environment and Natural Resources Office |
  | MASSO | Municipal Assessor's Office |
  | MHO | Municipal Health Office |
  | TOURISM | Municipal Tourism Office |
  | MEO | Municipal Engineering Office |
  | MTO | Municipal Treasurer's Office |
  | MACCO | Municipal Accounting Office |
  | MBO | Municipal Budget Office |
  | LCR | Local Civil Registry Office |
  | HRMO | Human Resource Management Office |
  | PESO | Public Employment Service Office |
  | LYDO | Local Youth Development Office |
  | DILG | Department of the Interior and Local Government |
  | DTI | Department of Trade and Industry |
  | COA | Commission on Audit |
  | PNP | Philippine National Police |
  | DAR | Department of Agrarian Reform |
  | COMELEC | Commission on Elections |

- Decisions: none recorded as ADRs.

## Design references
- Design system: `design-system/lgu-employee-inventory/MASTER.md`. Page override: `pages/search.md`.
- Light mode, portrait only.
- Screen widths: Android phone, 360dp and 412dp.
- Navigation: three bottom tabs, Search (opens first) | Offices | Dashboard.

## User Stories

### US-1: Seed the roster from the receiving files
**As** the owner, **I want** the current roster loaded into the app once, **so that** I can search real Employees from day one.

**Accepts when:**
- [ ] A seed report is produced from the two source sheets before anything goes into the app. It lists counts per Office and per Employment Status, every Needs Review row, and every row with a suspect name (a single letter or a digit in a name field, or an empty last or first name).
- [ ] The app's data is built only from a seed report the owner approved.
- [ ] On first launch the app holds exactly the Employees in the approved seed report, with matching counts per Office and per Employment Status.
- [ ] Office headers map to the 26 Offices exactly as listed in Assumptions.
- [ ] Permanent/Casual rows get the Employment Status of their fill color as listed in Assumptions. Head of Office rows get Head of Office = yes and status Needs Review.
- [ ] A suffix written inside the last or middle name (e.g. `DELA CRUZ JR.`) is moved to the suffix field.
- [ ] Names are trimmed, uppercase, with single spaces.

**Rejects when:**
- [ ] The seed runs a second time on a later launch, or after an app update, and overwrites or duplicates Employees.
- [ ] A source row is silently dropped or guessed. Every row is either imported or listed in the seed report.
- [ ] An ID No. is stored.

### US-2: Search Employees by name
**As** the owner, **I want** to type part of a name and see matching Employees instantly, **so that** I can find anyone in one step.

**Accepts when:**
- [ ] The app opens on the Search tab with the search box focused and the keyboard open.
- [ ] With an empty search box, all Employees are listed A–Z by last name, then first name.
- [ ] Each typed word must match part of the last, first, middle name or suffix. Word order doesn't matter, case is ignored, extra spaces are ignored, and ñ matches n. "dela cruz juan" finds JUAN DELA CRUZ.
- [ ] Each result shows `LAST, FIRST MIDDLE SUFFIX` and, under it, `Office · Employment Status`. Head of Office Employees show a "Head" tag.
- [ ] Matched characters are highlighted in accent color and bold.
- [ ] Results update within 100 ms of each keystroke on a mid-range Android phone with the seeded roster.
- [ ] A ✕ button clears the search box.
- [ ] Tapping a result opens that Employee's detail screen (US-3). Pressing back returns to the same search text and scroll position.
- [ ] With no match, the screen shows "No employee found for “<query>”" and an "Add employee" button (US-6).
- [ ] Matches `pages/search.md` and MASTER.md at 360dp and 412dp.

**Rejects when:**
- [ ] Results require pressing Enter or a search button.
- [ ] A query of only spaces filters the list.

### US-3: View an Employee
Changed 2026-12-10: a Head of Office's detail screen names the Office they head, with its full name.
**As** the owner, **I want** to open an Employee's record, **so that** I can see their full name, Office and Employment Status.

**Accepts when:**
- [ ] The detail screen shows full name, Office (abbreviation and full name) and Employment Status.
- [ ] A Head of Office's detail screen shows `Head of <Office>`, for example `Head of GSO`.
- [ ] The detail screen has Edit (US-7) and Delete (US-8) actions.
- [ ] Matches MASTER.md at 360dp and 412dp.

**Rejects when:**
- [ ] An empty middle name or suffix leaves a stray space or comma in the displayed full name.

### US-4: Browse Employees by Office
Changed 2026-12-10: each Office row shows its full name and its Head of Office, so the owner sees who heads which Office.
**As** the owner, **I want** to see Employees grouped by Office, **so that** I can check who works in each Office.

**Accepts when:**
- [ ] The Offices tab lists every Office that has at least one Employee, A–Z, each with its abbreviation, full name and Employee count.
- [ ] Each Office row shows `Head: <LAST, FIRST MIDDLE SUFFIX>`. An Office with 2 or more Heads of Office lists every name, comma-separated.
- [ ] An Office with no Head of Office shows `No Head of Office` in muted text.
- [ ] Tapping an Office lists its Employees. Head of Office Employees come first with a "Head" tag, then the rest A–Z by last name.
- [ ] Tapping an Employee opens US-3.
- [ ] Counts and Heads of Office reflect adds, edits and deletes without restarting the app.
- [ ] Matches MASTER.md at 360dp and 412dp.

**Rejects when:**
- [ ] An Office with 0 Employees appears in the list.

### US-5: Dashboard counts per Employment Status
**As** the owner, **I want** totals per Employment Status, **so that** I know how many JO, Permanent, Casual and other Employees there are.

**Accepts when:**
- [ ] The Dashboard tab shows the total Employee count and a count for each Employment Status, Needs Review included.
- [ ] The status counts add up to the total.
- [ ] Tapping a status opens the list of Employees with that status, A–Z by last name. Tapping one opens US-3.
- [ ] Counts reflect adds, edits and deletes without restarting the app.
- [ ] Matches MASTER.md at 360dp and 412dp.

**Rejects when:**
- [ ] A status with 0 Employees is hidden. It shows 0.

### US-6: Add an Employee
Changed 2026-12-10: a new Office takes an optional full name and an abbreviation of letters and digits, and the Head of Office switch marks only this Employee.
**As** the owner, **I want** to add a new Employee, **so that** new hires can be found.

**Accepts when:**
- [ ] The "+" button on Search and Offices, and "Add employee" on the no-results screen, open the add form.
- [ ] The form has last name, first name, middle name, suffix, Office (picker), Employment Status (picker), and Head of Office (switch). Each field has a visible label.
- [ ] Last name, first name, Office and Employment Status are required. A missing one shows an error under that field.
- [ ] The Office picker lists all Offices, empty ones included, and can add a new Office: abbreviation required (letters and digits only, up to 10, saved uppercase), full name optional. A new Office stays in the picker with 0 Employees, and its full name shows wherever Office full names show.
- [ ] The Head of Office switch marks only this Employee. Other Heads of Office of that Office keep their mark.
- [ ] Typed names are saved in uppercase.
- [ ] If the full name and Office match an existing Employee, a warning names that Employee and offers "Save anyway" or "Cancel". Cancel saves nothing.
- [ ] Save shows a saving state, disables the button against double taps, and confirms with "Employee added". The new Employee appears in search, Offices and Dashboard at once.
- [ ] A failed save shows an error and keeps the form contents.
- [ ] Matches MASTER.md at 360dp and 412dp.

**Rejects when:**
- [ ] A new Office duplicates an existing one, ignoring case and spaces.
- [ ] A new Office abbreviation holds anything but letters and digits, or more than 10 characters.
- [ ] Employment Status is set to anything outside the fixed list.

### US-7: Edit an Employee
Changed 2026-12-10: moving a Head of Office to another Office turns the Head of Office switch off.
**As** the owner, **I want** to correct an Employee's name, Office, Employment Status or Head of Office mark, **so that** the roster stays current.

**Accepts when:**
- [ ] Edit on the detail screen opens the same form as US-6, filled with the current values.
- [ ] The same validation, duplicate-name warning, saving state, double-tap guard and error handling as US-6 apply.
- [ ] Save confirms with "Changes saved" and returns to the detail screen showing the new values. Search, Offices and Dashboard reflect them at once.
- [ ] Leaving the form with unsaved changes asks "Discard changes?". Cancel stays on the form.
- [ ] Changing a Head of Office's Office turns the Head of Office switch off and shows "Head of Office removed: moved to another Office". The switch can be turned back on before saving.

**Rejects when:**
- [ ] The duplicate-name warning fires for the Employee being edited against itself.

### US-8: Delete an Employee
Changed 2026-12-11: a failed delete shows an error, and deleting an Office's only Head of Office says the Office will have no Head of Office.
**As** the owner, **I want** to delete an Employee who left, **so that** the roster only holds current Employees.

**Accepts when:**
- [ ] Delete on the detail screen asks "Delete <FULL NAME>? This permanently removes them from the app." with "Delete" and "Cancel".
- [ ] Delete removes the Employee, confirms with "Employee deleted", and returns to the previous list. Search, Offices and Dashboard reflect it at once.
- [ ] An Office left with 0 Employees disappears from the Offices list but stays in the Office picker.
- [ ] When the Employee is their Office's only Head of Office, the question adds "<Office> will have no Head of Office."
- [ ] A failed delete shows "Couldn't delete. Try again." on the detail screen and changes nothing.

**Rejects when:**
- [ ] Cancel changes anything.
- [ ] A double tap on Delete deletes more than once or shows an error.

### US-9: Export the roster to Excel
Changed 2026-12-11: the Head of Office column reads `Yes` or is empty, the button sits under the status counts, and a failure says "Couldn't export. Try again."
**As** the owner, **I want** to export all Employees to an Excel file, **so that** I have a backup if the phone is lost or reset.

**Accepts when:**
- [ ] An "Export to Excel" action on the Dashboard creates an `.xlsx` file named `lgu-employees-YYYY-MM-DD.xlsx`, with one row per Employee and the columns Last Name, First Name, Middle Name, Suffix, Office, Employment Status, Head of Office.
- [ ] The file opens the Android share sheet, so it can be saved to Files or Drive or sent.
- [ ] Rows are sorted by Office, then last name. The row count equals the Dashboard total.
- [ ] The Head of Office column reads `Yes` for a Head of Office and is empty for everyone else.
- [ ] The "Export to Excel" button sits under the Employment Status counts. While exporting it reads "Exporting…" and can't be tapped again.
- [ ] Closing the share sheet, saved or not, shows nothing more. The app can't tell whether the file was saved.

**Rejects when:**
- [ ] Export fails silently. A failure shows "Couldn't export. Try again." under the button.

### US-10: Set the Head of Office
**As** the owner, **I want** to choose who heads an Office from that Office's Employee list, **so that** every Office shows who is in charge.

**Accepts when:**
- [ ] An Office's Employee list shows a "Set Head of Office" button at the top when the Office has no Head of Office, and "Change Head of Office" when it has one.
- [ ] The button opens a list of that Office's Employees only, A–Z.
- [ ] Choosing an Employee asks "Make <FULL NAME> Head of <Office>?" with "Confirm" and "Cancel".
- [ ] Confirm gives the chosen Employee the Head of Office mark, removes it from the Office's previous Head of Office (who stays in the roster), and confirms with "Head of Office updated". Search, Offices and the detail screen reflect it at once.
- [ ] The chosen Employee's Employment Status stays unchanged.
- [ ] A failed save shows "Couldn't save. Try again." and changes nothing.

**Rejects when:**
- [ ] Cancel changes anything.
- [ ] A double tap on Confirm saves more than once or shows an error.
- [ ] An Employee from another Office can be chosen.

### US-11: Install the app on the phone
**As** the owner, **I want** the app installed as its own app with my current roster, **so that** I can use it without the PC.

**Accepts when:**
- [ ] The APK installs from the EAS download link and opens with the PC off and the phone in airplane mode.
- [ ] On first launch the roster equals the Expo Go export it was built from: the Dashboard total equals the file's row count, and Heads of Office and Employment Statuses are kept.
- [ ] A later build installs over it and keeps the data (same signing key, stored by EAS).

**Rejects when:**
- [ ] A real name is committed to the repo.
- [ ] The APK opens with an empty roster.
- [ ] The export file has a row with an unknown Employment Status or an empty last name: the conversion stops and names the row, and never skips it silently.

## Critical workflows
- CW-1: Find an Employee: US-1 → US-2 → US-3
- CW-2: Maintain the roster: US-6 → US-2 → US-7 → US-5 → US-8

## Out of Scope
- Login, PIN or user accounts. Personal use on one phone.
- ID No., position, daily rate, contract dates, source of fund, work station. The app is for finding names, Office and Employment Status.
- The monthly JO history file and status or contract history.
- Re-importing Excel after the seed. It would overwrite edits.
- Search filters by Office or status. US-4 and US-5 cover those views.
- Renaming or deleting Offices, and Office full names.
- Archive or restore of deleted Employees. The source Excel files remain the original record.
- Change log of edits.
- Dark mode, landscape, iOS, tablets, sync between devices.
