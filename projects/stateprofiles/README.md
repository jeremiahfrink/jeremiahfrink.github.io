# State Education Profiles: strategist dashboard (draft)

<img src="assets/ie-logo-full.png" alt="Impact Edvisors" width="220">

**Created by Impact Edvisors LLC · internal trial version, December 2026.** Not approved for publication. © 2026 Impact Edvisors LLC.

A static website for strategists to explore K–12 state education profiles: sourced policy facts by curated policy area, state cards, comparisons of selected states, national measures for all 50 states, a watch list, review flags and a way to flag issues. It is plain HTML and JavaScript with one pre-built data file, so there is no server, database or login.

![Home](docs/screenshots/home_v2.png)

## Try it

- **On GitHub Pages:** open `https://<your-account>.github.io/<repo-name>/`. Setup steps are in [docs/SETUP.md](docs/SETUP.md).
- **On your own computer:** download the repo (Code → Download ZIP), unzip it and open `index.html` in Chrome, Edge, Safari or Firefox.

## What's inside

| View | What it does |
|---|---|
| Home | Entry point: key figures, policy-area tiles, upcoming watch items, quick comparison groups |
| States | Cards for each profiled state with key national measures and research coverage |
| State page | At a glance, national measures with ranks, strategic findings, watch items, facts by policy area, state statistics, coverage and open questions, regional organizations (secondary) |
| Explore by policy area | Curated policy areas → research questions → keyword; state-by-state answer status and what is still missing; side-by-side mode |
| Compare | Choose states, save named groups, compare national measures, line up a policy area, export CSV |
| National view | Rank all states on one comparable measure |
| Watch list | Dated check-ups from the owner's follow-up list |
| Coverage & status | Approval, Tier 1–2 coverage and flags for each profile |
| Issues | The project review list (every ⚑ flag with its reason, filterable by state and policy area) and issues flagged by users |

Every fact has an **ⓘ** button that shows its sources with links to the original pages. **Sources in this view** lists the sources behind everything on screen after your filters. **⚐ Flag an issue** saves a concern together with the page, section, item and search filters.

## Where your data is stored

Comparison sets, saved groups and flagged issues are kept **in each person's own browser** (localStorage). Nothing is sent to a server. To send issues to the owner, use **Issues → Export CSV**, **Copy for email** or **Export file to share**. The storage code (`assets/storage.js`) is a separate piece so it can switch to account sign-in later.

## Giving feedback

Use the **Send feedback on GitHub** link in the footer of the site, or open an issue in this repo with the *Dashboard feedback* form.

## Updating the data

`data/site_data.js` is generated from the project's research files by `tools/build_site_data_v1.py`. Those source files live in the project workspace, not in this repo. To refresh, run the script there and replace `data/site_data.js` in this repo:

    python3 -I tools/build_site_data_v1.py /path/to/project-files   # writes site/data/site_data.js under that folder

## Caveats

- This is a draft. ⚑ flags mark facts that are out of date or possibly inaccurate. Recheck flagged facts and source links before quoting.
- National measures come from NCES, Census and NAEP files and lag one to three years. State-reported figures use each state's definitions.
- `robots.txt` and a `noindex` tag ask search engines not to list the site. That does **not** make it private (see docs/SETUP.md).
