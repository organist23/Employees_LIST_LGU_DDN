# Fix 2026-12-15: HRMO logo as the app icon

Feature: app icon only. No story, schema or business rule changes.
Seams: none automated (an image asset). Manual: the owner installs the APK and sees the icon.
Regression E2E: none, no code changed.

## Results
- `npx jest`: 154/154 passed (pre-commit hook on `5c47546`).
- Icons made from the owner's HRMO logo: `assets/icon.png` 1024 px, adaptive foreground (logo in the inner 66%), white background, monochrome. Adaptive `backgroundColor` set to `#FFFFFF`.
- Masked preview checked before commit.
- APK built with `npm run build:apk` by the owner (seed: 425 Employees, from a corrected 2026-12-15 export).

Known limit: the logo source is 447 px, so the 1024 px icon is upscaled. The splash screen is unchanged.
- Phone check: pass. The owner installed the APK and the HRMO icon shows (2026-12-15).
