# Family Kitchen 1.3
Static GitHub Pages application. Back up your existing data via More → Import, export & backup before replacing index.html, app.js, style.css and README.md in the same location. The storage key remains `family-kitchen-v1`; same origin and browser are required. No API, login or shared sync yet.

## Everyday use
Home shows today's meals and prep in the selected week. Menu gives the complete week, with print and direct recipe access. Shop has List review and In the store modes, category sections, search, jump buttons, undo, and optional quantities/notes. All items restores hidden Have/Purchased entries. The week selector applies across views.

## Grocery imports
Add multiple groceries using a multiline text area or semicolons (e.g. `Ramen; Tomatoes; Cottage cheese`). Optional fields use `name | amount | category`. JSON arrays of objects with name, amount and category also work. Preview before adding. Existing exact manual duplicates are skipped; possible overlaps with recipe ingredients are flagged, not merged. Categorization is heuristic, not AI.

## Recipe library
Recipes → AI recipe template downloads the exact JSON contract and AI instructions. Give it and a recipe URL to an external AI. Import the resulting version 1 recipe-library JSON; recipes are saved separately from weekly plans. Manual create/edit, source links, favorites, recipe search, and adding to a selected week are supported. Directions open immediately; ingredients can be collapsed for standalone recipes. Scheduled recipes scale ingredient amounts, but original directions must be reviewed for embedded quantities. No automatic dietary clearance. Existing weekly meal history remains available. Meals we'd like (More) is exported with the AI planning context.

## Limitations
Data is local per browser/device. No authentication, backend, API, or Drive synchronization. Existing v1 meal-plan JSON remains compatible. Grocery unit conversion is not automatic. Recipe ingredients and source URLs need verification; the template does not fetch websites itself. Use backup to transfer data. Do not publish private backups or meal plans to GitHub. 
