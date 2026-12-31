# Family Kitchen 1.4.1 — Firebase + linked email login

This static GitHub Pages release preserves version 1.4's shared household, file-based AI planning, recipe reviews, shopping and backup workflows. It adds email/password login linked to the same Google user, password reset, and a separate recipe-library export.

## Install on the existing site

1. From the existing site, download a full household backup and keep it private. Do not clear browser data.
2. Keep the existing configured `firebase-config.js` from the earlier package. This ZIP intentionally does not overwrite it. If necessary, copy `firebase-config.example.js` to `firebase-config.js`, and paste the API key from Firebase Console > Project settings > Your apps. Confirm all values against the console. Never add an AI key or service-account credentials to this file.
3. Upload/replace only these files in the same GitHub Pages folder: `index.html`, `app.js`, `style.css`, `sync-core.js`, `firebase-sync.js`, plus your configured `firebase-config.js` if not already uploaded. Do not change the URL, or the existing browser-local data may not be visible.
4. Open https://www.impactedvisors.org/projects/home/meal/ after GitHub publishes the update. Confirm the header says v1.4.1.
5. See FIREBASE-SETUP.md for authentication rules and first-time migration.

## Use either login method
On a computer, sign in with Google first. After successfully connecting to the shared household, click **Set up email sign-in** near the top. Enter and confirm a new Family Kitchen password (not your Google password). The app links the password to the existing Google user, not a separate registration. Then on iPhone choose **Email sign-in** and enter the same email and the new password. Use **Forgot password?** if needed. Each household member establishes their own password.

## Data portability
More > Import, export & backup includes full household JSON backup, current selected week export, recipe library export and planning-context export. Standalone recipe exports are importable in the version 1 recipe-library format; the full backup additionally captures all ratings, notes, history, plans, shopping and household information. Restore a full backup in local mode; to migrate to a new empty Firebase household, restore locally first and then initialize the new household from existing data. Replacing an existing live shared household from a backup is deliberately not enabled; it requires a tested destructive-restore workflow. Keep backup files private. Local and shared data are distinct; when signed out, the original browser-local copy returns.

## Everyday usage
Home shows today's meals and prep in the selected week. Menu gives the complete week, print and direct recipe access. Shop has List review and In the store modes, categories, search, quantity adjustments and notes. Week selector applies across views. Recipes supports separate recipe imports, source links, favorites, ratings and notes. Add other groceries through multiline text, semicolons, or supported JSON.

## AI and testing
External AI remains fully supported via planning-context/meal-plan JSON, recipe template/library imports and grocery imports. Embedded AI is not enabled. The Firebase project, authorization and real-device linkage must be tested against the live project by the household. Syntax checks, mock auth tests and sync-core unit tests are included; the actual live Firebase API and Firestore rules were not exercised in this packaging environment.
