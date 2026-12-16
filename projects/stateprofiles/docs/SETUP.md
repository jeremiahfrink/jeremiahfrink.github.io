# Putting the dashboard on GitHub

## Important: who can see it

A **GitHub Pages site is public on the open web**, even when the repository is private. Only GitHub Enterprise Cloud can limit Pages to signed-in members. Anyone with the link can open a Pages site, although `robots.txt` and `noindex` ask search engines not to list it.

Choose one:

| Option | Who can see it | Best for |
|---|---|---|
| **A. Private repo, no Pages** | Only people you invite to the repo | Reviewers who download the ZIP and open `index.html` |
| **B. Public Pages site** | Anyone with the link | Easy clicking for a trial, if public visibility of the draft is acceptable |
| **C. Private repo + Cloudflare Pages + Cloudflare Access** (later) | Only email addresses you list | A private hosted site (free for small teams) |

## Steps (web browser only, no command line)

1. Sign in at github.com and click **New repository**. Use a name like `state-profiles-dashboard`, choose **Private** (option A or C) or **Public** (needed for free Pages, option B), and leave "Add a README" unticked. Click **Create repository**.
2. On the new repo page, click **uploading an existing file**. Unzip `state-profiles-dashboard.zip` on your computer, open the `state-profiles-dashboard` folder, select **everything inside it** (including the `.github` folder and the `.nojekyll` file; on a Mac press Cmd+Shift+. to show hidden files) and drag it onto the page. Click **Commit changes**.
   - If the hidden files don't upload, add them afterwards: **Add file → Create new file**, name it `.nojekyll`, leave it empty and commit. Do the same for `.github/ISSUE_TEMPLATE/feedback.yml` by pasting its contents.
3. **Option B only:** go to **Settings → Pages**. Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and click **Save**. After a minute or two the site is at `https://<your-account>.github.io/state-profiles-dashboard/`.
4. **Invite a reviewer:** go to **Settings → Collaborators → Add people**. For a private repo they can download the ZIP (Code → Download ZIP) and open `index.html`, and they can file feedback issues.

## Updating later

Upload a new `data/site_data.js` (or changed files) with **Add file → Upload files** on the same folder, then commit. Pages refreshes automatically.
