# Draw Your MOS

Source for **drawyourmos.com**: the free Butter Bar Compass officer career-fit assessment, from Colonel of Cards (a brand of Adigeni LLC).

- Single static page: `index.html` (all CSS and JS inline, no build step).
- Assessment answers are stored only in the visitor's browser (localStorage); nothing is sent to a server.
- Deploys to Netlify from the `main` branch. Publish directory: repo root. No build command.

## Making changes

1. Branch off `main`, edit `index.html`, open a pull request.
2. Netlify builds a deploy preview for the PR. Check it.
3. Merge to `main` and it goes live.

Data in the page (MOS profiles, timeline, sources) is dated "current as of" in the footer. Update that line when data changes.
