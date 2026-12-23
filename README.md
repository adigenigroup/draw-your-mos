# Draw Your MOS

Source for **drawyourmos.com**: the free Butter Bar Compass officer career-fit assessment, from Colonel of Cards (a brand of Adigeni LLC).

- Main page: `index.html` (all CSS and JS inline).
- v4.0+: Rank Ladder MOS Explorer at `/rank-ladder/` (`rank-ladder/index.html`, insignia art in `rank-ladder/ranks/`). It uses the same colour tokens and type as the main page (navy `#151D21`, gold `#C4AB70`, paper `#EDF0E9`, teal `#477C80`; Barlow Condensed + Inter). Keep them in step when either page changes.
- Release history: see `CHANGELOG.md`. Bump `<meta name="version">` and the footer version on each release.
- Assessment answers are scored and stored in the visitor's browser (localStorage). Individual answers never leave the device.
- v2.0+: the report is email-gated. On unlock, a Netlify Form (`compass-report`) receives email, optional first name, stage, standing, contract and top five fields. Submissions appear under Netlify → Forms. Form detection must stay enabled.
- v2.0+: Pathway Tracker at `#tracker` (checklist saved in the visitor's browser).
- Deploys to Netlify from the `main` branch. Netlify runs `npm run build`, which copies only the public pages and the two PDF libraries into `dist/` and publishes that. **A new page or folder must be added to `PAGES` in `scripts/build.mjs` or it won't go live.**
- Shared server code (signed codes, per-address limits, email sending) is in `netlify/lib/guard.mjs`. Per-address limits use Netlify Blobs.
- Security headers are in `netlify.toml`. A new outside script, font or image host must be added to the Content-Security-Policy there.

## Making changes

1. Branch off `main`, edit `index.html`, open a pull request.
2. Netlify builds a deploy preview for the PR. Check it.
3. Wait for the `security-gates` checks: secret scan, code scan, dependency audit, script syntax and tests. To run most of them yourself: `npm ci --ignore-scripts && npm run check && npm test && npm run build`.
4. Merge to `main` and it goes live.

Data in the page (MOS profiles, timeline, sources) is dated "current as of" in the footer. Update that line when data changes.

## Analytics (v3.6+)

Google Analytics 4, property **Draw Your MOS** (account NAVGT Analytics), web stream `drawyourmos.com`, Measurement ID `G-T56W5H905L`. The tag is the first script in `<head>`.

- Loads only on `drawyourmos.com`. On a deploy preview or localhost, add `?ga_debug=1` to the URL to load it in DebugView mode.
- Off when the visitor turns it off (Privacy section on `#legal`, saved as `dym-ga-optout`) or sends Global Privacy Control.
- Hash views (`#tracker`, `#legal`, `#deck`, etc.) are sent as virtual page views (`/tracker`, `/deck`...). Enhanced measurement's history-based page views are turned off in GA so they don't double count.
- Never send answers, names or emails to GA. Add events with `trk('event_name',{...})`.

| Event | When |
|---|---|
| `compass_start` / `compass_resume` / `compass_restart` | Start, resume or start over the Compass |
| `compass_step` | Each new step reached (`step_number`, `step_type`, `total_steps`): the drop-off funnel |
| `compass_complete` | "Deal my hand" |
| `report_gate_view` | Email gate shown |
| `email_code_sent` / `email_code_resend` / `email_code_invalid` / `email_code_error` | Verification flow |
| `generate_lead` | Report unlocked, email captured (`verified`) **key event** |
| `updates_request` / `updates_signup` | Contact page: confirm link requested / signup confirmed |
| `report_view` / `report_download` / `report_copy` / `compass_retake` | Report actions |
| `mos_view` | MOS card opened (`mos_code`, `mos_title`) |
| `deck_filter` | Deck filter chip |
| `compass_field_click` | Hero compass field clicked |
| `standing_calc_use` | Standing calculator first used |
| `track_my_ace`, `tracker_mos_change`, `tracker_grade_change`, `tracker_milestone`, `tracker_fill`, `tracker_clear`, `tracker_copy` | Pathway Tracker |
| `shop_click` | Any colonelofcards.com link (`section`, `link_text`) **key event** |
| `mentor_click` | Any milmentor.com link **key event** |
| `compass_cta_click` | Any "Take the Compass" link |
| `rank_ladder_rank` / `rank_ladder_track` / `rank_ladder_card` | Rank Ladder page: rank tapped, contract changed, MOS card opened (`mos_code`, `mos_title`) |

Enhanced measurement also records scrolls, outbound clicks, file downloads and form interactions automatically. The Rank Ladder page sends its own standard page view.
