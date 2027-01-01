# Family Kitchen 1.5 — collaborative planning and family cookbook

This release extends the live 1.4.1 app. Keep the current GitHub Pages URL, Firebase project, security rules, linked accounts, and configured `firebase-config.js`. No new Firebase service, AI subscription or API key is required. Existing v1 household backup and meal-plan formats remain supported.

## Update instructions
1. On the live v1.4.1 site, wait for **Shared household · synced**. Download a full household backup and store it privately.
2. Unzip this package. In the same GitHub Pages folder, upload/replace:
   `index.html`, `app.js`, `style.css`, `sync-core.js`, `firebase-sync.js`, `planner-core.js`, `planner-ui.js`.
3. **Keep the working firebase-config.js in place.** It is not included in this ZIP; the example is for disaster recovery only. Do not overwrite with a blank template. No change to Firestore rules or login providers is necessary.
4. After GitHub Pages deploys, refresh. Confirm v1.5, synced state, and existing meals/recipes/ratings. Refresh all household devices so both use the same release. Do not edit with old and new versions simultaneously.
5. If something is wrong, retain your backup, report the problem, and if necessary restore the v1.4.1 website files while keeping the configured Firebase file. Do not reset the database. Older UI won't show the new idea/status/category fields; avoid editing data in an older version unless necessary.

## What's new
- Home, Plan, Recipes, Shop, More navigation. Account controls collapse under Account; the sync status remains visible.
- In Plan, add a quick meal idea for any week, a selected week, or a specific day. Ideas have optional notes, contributor attribution and status. Confirm incomplete meals as Recipe needed; choose a cookbook recipe to confirm a meal and populate shopping. No ingredients are guessed for incomplete ideas.
- Select any date and meal type (dinner, breakfast, lunch, snack). Move/copy meals with prep dates shifted. Add additional saved components, mark completion, remove meals with confirmation. Confirmed meals and grocery ingredients remain in the original v1 plan structure.
- Cookbook and past meals are separate. From history or meal detail, use Add to cookbook to save a reusable full meal, preserving its component alternatives. Save individual recipes directly to the cookbook. Optional favorites, editable chapters/tags, recipe search, Want to try and Frequently used. Frequency derives from matching past scheduled meals and explicitly completed meals (not proof a past meal was actually cooked). Historical favorites remain accessible; saved recipes are not automatically duplicated.
- Recipe pages retain ingredients/directions, source links, ratings and notes. Complete meals preserve component quantities; optional photo URL can be opened as a link, not automatically fetched. Meal cooking mode provides temporary step checkboxes.
- More > AI exchange & files: copy planning prompt (includes confirmed meals and ideas), paste structured JSON or FAMILY KITCHEN meal-ideas text, or retain file workflow. Preview selections. Existing meal slots are unchecked by default and only replaced with explicit selection + confirmation. General/weekly/day ideas stay separate from confirmed meals. No AI API is called.
- More > AI exchange & files: full household backup, current plan export, cookbook export, local restore. Existing shared database restore remains intentionally disabled; a local backup may seed an empty shared household. Shopping retains review/store views, notes, grouped items, Have/Purchased, and unchanged requirements are preserved.
- Check all substitutions, labels and dietary suitability manually; ingredient flags are not a safety guarantee.

## Test status and limitations
Syntax, sync-core tests, mock authentication tests, planning helper tests and simulated UI events passed. The local Chromium launch was unavailable; a browser regression script is included for use with functional Chromium and local HTTP server. The actual live Firebase backend, iPhone UI and desktop visual layout need household validation. No actual database or authentication settings were modified. Copy/paste supports full v1 meal-plan JSON, v1 recipe-library JSON, meal-ideas JSON or the documented plain-text block, and shopping list JSON. Arbitrary prose is not parsed. Some photo functionality, nutritional calculation, scheduled reminders, shared backup replacement, and embedded AI remain future work.
