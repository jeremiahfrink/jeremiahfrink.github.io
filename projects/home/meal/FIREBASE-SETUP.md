# Family Kitchen 1.4.1 — Firebase configuration
This is a static GitHub Pages site. The code is ready for Firebase, but no live project has been connected. You can test it locally as before. No paid API or billing setup is required for this release.

## 1. Create a dedicated Firebase project
Use your existing Google account at https://console.firebase.google.com/ and create a NEW project for Family Kitchen (recommended). Do not overwrite the rules of a project used for other applications. Analytics is optional and not used by this app. Keep your current GitHub Pages hosting; Firebase supplies authentication and data only.

## 2. Register the web app
In Project settings > General > Your apps, register a Web app (</>). Use a nickname such as Family Kitchen. You do not need Firebase Hosting. Keep the already configured `firebase-config.js` from the earlier package, or copy `firebase-config.example.js` to `firebase-config.js` and populate the values from your Firebase Console:
```js
window.FAMILY_FIREBASE_CONFIG = {
  apiKey: "your Firebase web API key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  appId: "your web app ID",
  messagingSenderId: "your sender ID"
};
```
Use the exact values displayed by Firebase. This web config is public project identification, not an administrative credential. Never put OpenAI keys or service-account credentials in GitHub.

## 3. Enable Google sign-in
Authentication > Get started > Sign-in method > Google > Enable. Select a project support email and save. In Sign-in method, also enable Email/Password (not email link). Authentication > Settings > Authorized domains: add the exact hostname of your published site, without https:// or a path (for example, your current custom domain, or your GitHub Pages hostname). If you use a separate test hostname, authorize it too. Use Google popup sign-in once on a computer. After successful shared connection, choose Set up email sign-in and create a separate Family Kitchen password linked to that same Firebase user. On iPhone, select Email sign-in with the same email and new password. Forgot password sends a reset email. Do not create a separate password-only account. For Google popups, use Safari/Chrome rather than an embedded browser. No OAuth client secret is required by the app.

## 4. Create Firestore
Firestore Database > Create database, Standard edition/default database, appropriate US region (location cannot easily be changed). Start in production mode. Under Rules, if not already published, copy the supplied `firestore.rules` text (the same rules supplied in the setup chat). Replace both placeholder email strings with your and your wife's exact Google sign-in addresses. Publish the rules. The supplied rules deny other accounts, even if they can open the GitHub site. They permit both verified, Google-linked accounts signed in via Google or password to read and change the one shared household. If adding other authorized adults later, edit the list and republish.

IMPORTANT: do not upload the customized rules containing private email addresses to a public repository. Publish them only in Firebase's Rules editor. The supplied placeholder file by itself denies all real accounts. Never use public test-mode rules.

## 5. Update GitHub
Download a backup of v1.3 from the browser containing your current plans and grocery checks first. Keep it private. Replace the website files in the SAME GitHub Pages folder; do not overwrite your already configured firebase-config.js with an empty template and open the SAME website URL:
- index.html
- app.js
- style.css
- firebase-config.js (with real Firebase web config)
- sync-core.js
- firebase-sync.js

The other package files are setup guidance and tests, not required on the website. Do not publish backups, meal-plan JSON, or user email lists. The anonymous built-in dietary defaults remain in the source as in earlier versions.

## 6. Connect the two devices
On YOUR device with the current local data, click Google sign-in. Sign in using your authorized account. The first shared connection shows two explicit choices: Use existing local data (recommended), or Start with an empty household. Choose existing data, confirm, and wait for "Shared household · synced." This migrates the browser data to Firebase once, keeping the original browser-local copy intact. On your wife's computer, open the same URL and sign in with her authorized Google account; it loads the existing shared household. Set up email sign-in there, then use the linked email/password on her phone. Do NOT initialize a second copy. If an account is not authorized, sign out and correct the rules.

After establishing each password, sign out and sign in via email/password and verify existing recipe feedback still belongs to the same account. Test a grocery item marked purchased on one device, and confirm the change on the other. Test a recipe rating and note from each account, and confirm both appear. Import a meal plan once; both devices should see it. Test an unauthorized account; it should receive permission denied. These live Firebase checks must be done after configuration.

## Sync and backup behavior
Week selection and view settings are device-local. Shared plans, groceries, preparation status, recipe library, household profiles, requests and reviews synchronize. Data is partitioned by week and by collection records. Changes are debounced and committed with Firestore transactions and a three-way merge. Independent edits to different grocery items can merge; same-field conflicting edits stop sync rather than silently overwrite. Pending edits are kept in the open page, not a durable offline upload queue. If sync pauses, download an unsynced backup before reloading or signing out. Retry after reconnecting, or use Reload shared data only if you accept discarding the pending edits. Sign out restores the original local device copy, which will not automatically include cloud changes. Backup downloads include the full currently visible dataset; shared restore is intentionally disabled in this release to avoid overwriting the other user's data. A backup restored locally can seed a new empty household only. Keep browser backups regularly. More > Import, export & backup also offers a standalone recipe library JSON export.

## AI next phase (not enabled)
The app exposes a separate planning-context builder, meal-plan validator and review step. Next, implement an authenticated callable Cloud Function that accepts the planning context and returns a proposed plan using the same JSON contract. That function should check the authenticated user against the household allowlist, store the OpenAI secret in Firebase/Google Secret Manager, enforce usage caps and schema validation, and never activate a proposed plan without review. No AI function or billing account is deployed by this release.

Official docs:
- https://firebase.google.com/docs/auth/web/google-signin
- https://firebase.google.com/docs/firestore/security/get-started
- https://firebase.google.com/docs/firestore/manage-data/transactions
- https://firebase.google.com/docs/projects/api-keys
- https://firebase.google.com/docs/firestore/pricing
