# Daymark V2 — UI redesign starter

A responsive, installable task-management PWA concept built with plain HTML, CSS and JavaScript.

## Files
- `index.html` — app structure and screens
- `style.css` — responsive visual design
- `app.js` — task interactions and local data handling
- `manifest.webmanifest` — PWA metadata
- `sw.js` — offline caching

## Run locally
Open `index.html` in a browser for a basic preview. For PWA installation and service-worker testing, serve this folder over HTTPS or localhost (for example, with GitHub Pages).

## Important data note
To keep V1 data separate, this V2 starter stores tasks in browser `localStorage` under `daymark.v2.tasks`, and preferences under `daymark.v2.settings`. It will not read or overwrite V1's `daymark.tasks` and `daymark.settings` keys.

## Current scope
This is a front-end, local-first version. It does not include accounts, multi-device cloud sync, team collaboration, server-side database, or guaranteed background notifications. The language selector is a preference control; full Bengali UI translation is a later enhancement.

## Deploy
Upload the files to your V2 testing repository root. The manifest currently references `icon-192.png` and `icon-512.png`; add matching PNG files before validating PWA installability, or remove those icon entries until icons are available. Then check the GitHub Pages site and refresh/reinstall the PWA if the old cached version remains.
