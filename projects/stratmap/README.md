# Territory Coverage Dashboard: Client Manager Routing v7 · Standard Scenario

This folder is a complete replacement GitHub Pages website. Upload the **six files** in this folder to the root of your GitHub Pages repository. Keep file names unchanged.

## Changes in this version

- Accounts are attributed to the physical location state (`dnb_state`) from the December 2026 de-identified workbook, **not** the parent-account headquarters.
- All **12,251** account rows and **33 coded Client Managers** are retained. No manager/state group is discarded because it contains only a few accounts.
- The Client Manager roster is included as a reference: code, sales region, explicitly stated assigned strategist, stated states, and 2027 change. Scenario attribution is calculated independently from physical account geography.
- Scenario 1 / Scenario 2 and post-November 10, 2027 controls recalculate T/J portfolio accounts and manager counts. Manual state edits remain available per scenario.
- Pennsylvania assigns eastern district manager groups to T and west to Shared (J-first) before November 2027; west becomes J-only after. Missouri uses the supplied client manager groups for account assignment; **5% to T** remains the provisional statewide *student and spending* allocation. New York becomes a split in 2027 using the established CM group assignments and provisional financial percentage.
- State tiers 1 through 4 follow the user-supplied rankings; D.C. is grouped with Maryland (Tier 1) but not counted as an additional state.
- Student population uses NCES fall 2024 / 2024–25 national enrollment, with **FY2024** Census statewide spending. PA proportions were derived from district-level FY2025 analysis. NY financial split is still a proxy.
- The manager directory flags physical-state records outside the supplied manager's listed states; the records still count in the actual physical-state territory. Unresolved split-state routing stays in a separately disclosed review count.

## Important interpretation

**Account totals** are exact aggregates of all 12,251 rows in the supplied manager-account workbook. They are not counts of unique parent organizations. A manager can appear in both strategist profiles when their accounts span T and J coverage; the threshold for a manager to count in a working portfolio remains 10% of their accounts.

**Shared coverage** is J-first and may optionally be included in T's working opportunity. Its accounts are not duplicated in the overall source dataset. For the default scenario's PA territory, east is T and west is Shared until the 2027 change.

**Roster vs scenario:** the roster strategist is informational. The selected scenario determines each account's supported strategist through its physical state. The exceptions column indicates deviations from the manager's supplied state list. Such records should be reviewed rather than automatically discarded or moved to their parent-headquarters state.

**Data security:** GitHub Pages publicly serves `manager-data.json`, which contains only de-identified manager codes and state-level counts, no school/account names or street addresses. The page password is a client-side convenience gate, not true authorization. Consider server-backed authentication for protected data.

## Changing the plan

You can edit states and tiers directly on the site, save in the local browser, export JSON, and import later. State edits are scoped to the selected scenario / next-year combination, and do not overwrite the original source dataset.

## Validation

All 51 jurisdictions are available, including D.C.; the source manager file has 159 manager/physical-state groups totaling 12,251 records and 33 rostered managers. The underlying scenario calculation was checked for all eight scenario/Georgia/year configurations during development. This version exposes four standard scenario/year configurations with Georgia assigned to J by default; manual edits remain available.

## Updated standard configuration (v7)

- Default on first open: Scenario 1, **Georgia assigned to J**, **before November 10, 2027**. Select **Standard scenario** to return to this combination without deleting manual state edits.
- Current shared territory remains **ME, MA, RI, CT, NH, VT, WV**, plus **western Pennsylvania**. The map renders shared coverage orange with blue dots; eastern PA is T blue.
- User-facing strategist labels are **T** and **J**, including profile and manager-directory labels. No strategist names appear in the dashboard.
- This release uses a new browser storage key so a prior locally saved scenario does not override the new default. Export a prior plan before replacing the files if its manual edits are needed; the JSON import feature remains available.
- State-level manager/account data, tiers, and financial datasets were not changed by this default-selection update.

## Complete December 2026 deployment package

This ZIP contains all six current website files: `index.html`, `app.js`, `styles.css`, `education-data.json`, `manager-data.json`, and this `README.md`. It combines the latest scenario-based client manager routing, all four tiers, corrected physical-location account aggregates, shared map patterns, the Georgia-with-J standard setting, and the removal of the Georgia quick toggle. Upload all files into the same GitHub Pages root folder.

**Only the Next year toggle appears alongside Scenario 1/2 controls.** Georgia remains with J in the standard plan, but can be changed through the state editor. The on-page password is a convenience gate, not secure access control.
