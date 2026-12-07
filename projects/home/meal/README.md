# Family Kitchen v1.0

Static, mobile-friendly household meal management application. No API calls, external dependencies, accounts or server needed. Data persists in browser localStorage. No household-specific private information is included in the public source.

## Deploy to GitHub Pages
1. Create a repository (or a folder in an existing Pages repository).
2. Upload `index.html`, `style.css`, and `app.js` together in the same directory. README is optional.
3. For a separate repository, go to Settings → Pages, select Deploy from a branch, main, / (root), then Save. If your existing site uses another publishing workflow, place the three files in its published folder instead.
4. Open the Pages URL. For a subfolder, open its URL ending in `/family-kitchen/`. On mobile you can bookmark or add the page to your home screen.

## First use
- Household: enter your individual restrictions and preferences, shared rules and pantry notes. No real personal data is embedded in the public website.
- Week: choose the starting date; record who needs dinner, timing, cook, time available and agenda notes. Choose Export for AI.
- Upload the exported PlanningContext JSON to ChatGPT. Ask it to discuss the proposed menu first, then return the final meal plan as a downloadable JSON matching the included output example.
- Import the final plan on the website, review it and activate it. Review all dietary restrictions, ingredient labels and cross-contact before cooking. The application is not an allergy validator.
- Shopping: quantities from identical ingredient names and units are consolidated. Mark Have / Check / Buy / Bought and add extra items. No conversion between different units or automatic pantry deductions.
- Prep: check off dated tasks. Recipes: expand components, save favorites, and record feedback. Feedback is included in the next context export.
- Files: demo, current plan export, full backup/restore. Transfer backups manually to other devices. Imports replace a week and reset its grocery/prep statuses (manual grocery items are retained).

## Privacy & limitations
All data is local to the browser and origin; it is not shared or synced. Anyone with access to the browser profile can access it. Clearing site data deletes it. Back up frequently. Never commit planning exports, backups, private household information or API keys to GitHub. GitHub Pages site itself may be publicly accessible. If using an existing domain, other scripts on the same origin may have access to localStorage; a separate origin is preferable for privacy. No Google login, Drive integration, embedded AI or cloud database yet. Nutrition is supplied by external AI and may be inaccurate. Meal schedule is dinner-oriented; imported plans can contain other meal types. Recipe editing is via external AI and reimport, not an in-app editor. Do not assume that keyword warnings cover all allergens.
