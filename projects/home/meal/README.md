# Family Kitchen 1.5.1 — recipe-first planning

## Install on the existing GitHub Pages site
1. On the old site, wait for **Shared household · synced** and download a full backup privately.
2. Unzip this package. Upload/replace the following files in the existing meal-planning folder on GitHub:
   `index.html`, `style.css`, `app.js`, `planner-core.js`, `planner-ui.js`, `sync-core.js`, `firebase-sync.js`.
3. Keep your current **firebase-config.js** exactly as it is. It is intentionally not in this ZIP. Do not change the working authentication settings or published Firestore rules. The example config and setup documents are reference only. No API key, new Firebase project or subscription is needed.
4. Once GitHub Pages deploys, refresh on each device. Confirm v1.5.1, Shared household · synced, and existing plans and shopping lists. Both household users have the same views. Do not edit data from older versions simultaneously.
5. If anything is wrong, retain your backup and revert the website files if necessary, not the database. Never reset Firestore just to update the UI.

## Start with a recipe
- In Recipes, tap a recipe name to open it, or tap **Add to plan** without opening it. Both views offer This week, Next week, or Choose a day / other week.
- This week and Next week add a flexible idea to that week without changing the currently selected week or leaving the cookbook. The optional date path can assign a day or a whole week.
- In Plan, **Ideas for this week** appears above the days. Tap Plan meal for a linked recipe, choose a date and servings, and confirm. Only confirmed meals add groceries. If that slot already contains a meal, you can add the recipe as a component or keep a separate meal.
- From a planned meal, use Meal recipes or Manage meal recipes to add or remove individual components. Existing meal plans and original quantities are kept until you intentionally edit them.

## Save recipes from Pinterest or websites
- Recipes > **Add recipe**. Paste one or more URL(s). Optionally name a single link. Save links for later, or save links and copy AI instructions.
- Open your usual AI chat, paste the copied instructions (or set up one dedicated recipe assistant chat using the reusable instructions once). For later imports, send just the links to that chat.
- The external AI must read accessible recipe sources, keep the original link and the submitted link, preserve ingredient amounts, and return downloadable version 1 recipe-library JSON or a copyable JSON code block. Inaccessible pages remain saved links; do not fabricate ingredients.
- Back in Add recipe: Import recipe file, or expand Paste AI result instead. Review and save. A matched saved link is updated in place, preserving its ID and pending meal ideas. Matching is based on URLs (including submittedUrl), not guessing from titles. For unresolved redirects that the AI did not identify, an unmatched recipe may be saved separately.
- Add your own recipe allows a title and optional notes or link; ingredients, directions and servings can be provided later. Incomplete entries cannot be confirmed into groceries.
- Each recipe is an individual dish, not a complete meal. Save recipes from a historical or planned meal by selecting its individual components. Older combined meal entries remain readable in Older saved meal bundles; split them into reusable dishes. They are not offered as reusable whole meals. Existing historical plans and old bundle-level review data are not deleted. For a multi-dish meal, original whole-meal reviews are not automatically copied to each component.

## Organize the cookbook
- Tap a recipe name, then Edit chapter & tags. Choose a chapter, enter comma-separated tags, then Save details. The saved category and tags appear on the recipe detail page. Return to the cookbook to browse using chapter and tag filters. For detailed cooking changes, expand Edit recipe ingredients & directions.
- Favorites, Want to try, Frequently used, and Past meals remain available. Saved links are in their own filter; small cookbooks open chapters automatically. Ratings and notes remain separate by account.

## External planning AI
Plan manually, use AI only for ideas, or use More > AI exchange & files. Copy the planning prompt and discuss it with your AI; paste the resulting structured block or import its file. Existing confirmed meals are not replaced by default. File workflows and v1 formats remain supported. Incomplete saved recipe links are distinguished from complete recipes in planning context. No embedded AI calls or website scraping are performed.

## Tests and limits
JavaScript syntax, planner helper tests, simulated UI event tests (including recipe-to-week, metadata save, bookmark import, independent dish save, and Firebase record round-trip), sync-core tests and mocked authentication tests passed. The browser executable is missing in the build environment, so real desktop/iPhone visual checks and the live Firebase service have not been tested. Test the release on both devices after deployment. The package includes a browser regression script for an environment with functional Chromium and Playwright.
Always verify ingredient labels, dietary suitability, allergens, cross-contact and quantities. The app and AI are not safety certifications.
