# Daymark V2 — Premium UI Build

Mobile-first, installable PWA built with HTML, CSS and vanilla JavaScript.

## Included
- Premium Daymark-inspired UI with dark/light theme
- Dashboard, tasks, calendar, focus timer, goals, habits, insights, profile and settings
- Create/edit/delete/complete tasks, search, filters and sorting
- Task priority, notes, due date/time, project and repeat settings
- Local-first storage and JSON backup/restore
- PWA manifest, service worker and SVG brand assets

## Data compatibility
Existing V2 task data is preserved by retaining the localStorage key `daymark.v2.tasks` and settings key `daymark.v2.settings`. New modules use `daymark.v2.goals` and `daymark.v2.habits`. V1 keys are not read or modified.

## Deploy on GitHub Pages
1. Download and extract the ZIP.
2. Open the `daymark_v2_build` folder.
3. Upload all files and the `assets` folder to the root of your separate V2 repository.
4. Keep the folder structure exactly as provided.
5. Commit changes and wait for GitHub Pages to publish.
6. Open the V2 URL in Chrome and refresh. If the previous PWA is cached, close it and reopen after the service worker updates.

## Notes
- This build is frontend/local-first. Supabase authentication, cloud sync, server database and reliable background notifications are not included yet.
- The focus timer works while the page is open; it is not a guaranteed background timer.
- Repeat creates the next task when a repeated task is completed.
- Google Fonts are optional; system fallbacks are provided.
