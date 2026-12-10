# Search Page Overrides

> **PROJECT:** LGU Employee Inventory
> Rules here override `../MASTER.md`. Everything not listed follows Master.

## Role

Search is the home screen and the first bottom tab. It is the main way into every Employee record.

## Layout (portrait phone, 360–412dp wide)

- Search box pinned at the top, full width, 48dp tall, inside the safe area. It stays visible while the list scrolls.
- The search box has focus and the keyboard is open on launch.
- A ✕ clear button (44×44dp touch target, labelled "Clear search") shows inside the box while it has text.
- Results fill the rest of the screen in a virtualized list. Content stays clear of the keyboard.
- A "+" add button sits bottom-right above the tab bar (56dp, labelled "Add employee").

## Result row

- Row height at least 56dp, whole row tappable, pressed state visible.
- Line 1: `LAST, FIRST MIDDLE SUFFIX`, bold, 16sp, foreground color.
- Line 2: `Office · Employment Status`, regular, 14sp, muted foreground.
- Matched characters use the accent color (#0369A1) plus bold, so the highlight doesn't rely on color alone.
- Head of Office rows show a "Head" tag after the name.

## States

- Empty query: all Employees A–Z by last name.
- No match: "No employee found for “<query>”" plus an "Add employee" button.
- Returning from a detail screen keeps the query text and scroll position.
