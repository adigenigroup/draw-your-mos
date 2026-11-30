# Draw Your MOS

Source for **drawyourmos.com**: the free Butter Bar Compass officer career-fit assessment, from Colonel of Cards (a brand of Adigeni LLC).

- Single static page: `index.html` (all CSS and JS inline, no build step).
- Assessment answers are scored and stored in the visitor's browser (localStorage). Individual answers never leave the device.
- v2.0+: the report is email-gated. On unlock, a Netlify Form (`compass-report`) receives email, optional first name, stage, standing, contract and top five fields. Submissions appear under Netlify → Forms. Form detection must stay enabled.
- v2.0+: Pathway Tracker at `#tracker` (checklist saved in the visitor's browser).
- Deploys to Netlify from the `main` branch. Publish directory: repo root. No build command.

## Making changes

1. Branch off `main`, edit `index.html`, open a pull request.
2. Netlify builds a deploy preview for the PR. Check it.
3. Merge to `main` and it goes live.

Data in the page (MOS profiles, timeline, sources) is dated "current as of" in the footer. Update that line when data changes.
