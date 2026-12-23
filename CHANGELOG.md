# Changelog

## v4.11.2 · 23 Dec 2026 (mentor cards: major and above)

- **Rank menu** on the mentor form is now Maj, LtCol, Col and General officer. The server refuses any other rank.
- **Example card** for 0402 is now a major. Mentor invitations tagged "For officers & veterans" now say "For field grade officers".

## v4.11.1 · 23 Dec 2026 (wording)

- **Mentor invitations** now address field grade officers instead of "captains, majors and above" (home, Rank Ladder, mentor page, contact form, welcome email). The rank menu on the mentor form is unchanged.
- **"Tim Gick" is now "Timothy Gick"** on every page and in every email.

## v4.11 · 23 Dec 2026 (security hardening)

- **Updates signup is now confirm-first:** the form emails a confirm link and nothing else. The team email, welcome email and `updates` form entry happen only after the person presses Confirm. That email contains nothing the visitor typed.
- **Per-address email limits:** 5 codes per 15 minutes and 12 a day; 2 confirm links an hour and 3 a day.
- **Codes work once** and lock after 6 wrong tries.
- **Greetings** drop anything that isn't a plain name, so a link can't be placed in an email.
- **Mentor card CSV:** cells can't start a spreadsheet formula.
- **Report PDF:** page 3 no longer runs into the footer; the document title no longer shows HTML code.
- **Libraries:** jsPDF 2.5.1 to 4.2.1 (known advisories fixed). jsPDF and html2canvas are now locked npm dependencies instead of files in the repo.
- **Published files:** the site now publishes `dist/` only. README, changelog and server code are no longer served.
- **Security headers** added: Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- **Empty or malformed API requests** get a clear error instead of crashing.
- **Removed** the unused `/api/send-report` function.
- **Email error logging** from PR #20 is included, for every function.
- **17 function tests** (`npm test`), plus a syntax check for every page script (`npm run check`).

## v4.10.1 · 14 Dec 2026 (report: download only)

- **Report page:** removed the "Email me the PDF" button and its handler. "Download my report (PDF)" is now the only way to get the PDF. GA4 events `report_email_request`, `report_email_sent` and `report_email_error` no longer fire.
- **Email step consent:** now reads "Email me a code to unlock my report" (the report is no longer emailed).
- **Consent error message:** now reads "Tick the first box so we can email your code."
- The `/api/send-report` function is left in place but is no longer called from the site.

## v4.10 · 4 Dec 2026 (trademark hygiene)

Audit against the Marine Corps Trademark Licensing Office FAQ. No Marine Corps marks are used as branding; these changes tighten disclaimers and accuracy.

- **Standard disclaimer, word for word:** "Neither the United States Marine Corps nor any other component of the Department of War has approved, endorsed, or authorized this service." Added under the home hero, in every page footer, in Terms > Independent and unofficial, in the report PDF note, and in the footer of every email (code, report, welcome/contact, mentor).
- **Rank Ladder OSO band:** the gold "Ready to start?" band with three recruiting buttons is now a quiet "Haven't applied yet?" note with one OSO link and "not affiliated with Marine Corps Recruiting Command." It no longer reads as a recruiting funnel next to "Shop Colonel of Cards."
- **Data notes:** corrected the insignia line (O-1 to O-6 are standard insignia images, shown for reference only, never as a brand or on merchandise); added the MCRC non-affiliation line.
- **Terms > Content and marks:** Marine Corps names are trademarks of the U.S. Marine Corps, used descriptively; no endorsement implied.
- **No shopping CTAs (for now):** every "Shop Colonel of Cards" button is now "Visit Colonel of Cards"; the footer sitemap lists ColonelofCards.com instead of First Hand / Drone Deck / Commission Series; the home deck cards, career-map deck tiles and Path Tracker lose their Shop buttons; the report's "Practice the decisions" card is now "Meet the Colonel of Cards". GA4 event `shop_click` renamed `colonelofcards_click`.
- **Welcome/updates email:** dropped the "Semper Fidelis" sign-off (the email promotes products). Kept it on the one-to-one mentor email.

## v4.9.1 · 2 Dec 2026 (trademarks)

- **DrawYourMOS™:** gold ™ above and after the S on every wordmark (nav, footers, PDF report header) on every page.
- **Butter Bar Compass™** on its visible mentions (hero eyebrow and lede, buttons, footers, sitemap, report title, legal, contact page). Left off aria-labels and the prefilled lieutenant-to-mentor messages.
- Emails: header reads "Draw Your MOS™"; Butter Bar Compass™ in report, code and welcome emails.

## v4.9 · 2 Dec 2026 (Rank Ladder callouts)

- **New gold home-page band "See every rung before you climb."** (`#rank-ladder-cta`, between the Field Guide and the mentor band): a staircase of rank insignia from OC to Col (each step opens the Rank Ladder at that rank), quick chips ("What opens at 2ndLt / Capt / Col?") and a navy "Climb the Rank Ladder →" button.
- **Hero pill:** "NEW · Rank Ladder: every MOS that opens, OC to Col →" above the eyebrow.
- **Desktop nav:** "Rank Ladder" with a New tag.
- **Career map:** "Want it MOS by MOS?" strip linking to the Rank Ladder.
- **Field guide MOS cards:** gold "Where can 0302 take you? See it on the Rank Ladder →" above the mentor link.
- **Rank Ladder `?mos=`:** opens straight to that MOS card on the right contract and rank.
- GA4: `rank_ladder_cta_click` (from).

## v4.8 · 2 Dec 2026 (contact & updates hub)

- **/contact/ is now "Contact & updates"** with two paths side by side:
  - **Get updates (mailing list):** email, optional first name and role, and topics (Compass and MOS data, mentor program, Colonel of Cards decks and TDGs, Adigeni news). The team gets "New updates signup: …" at info@adigenigroup.com; the subscriber gets a welcome email (unsubscribe by replying). Saved to the Netlify form `updates` too, so the list downloads as CSV.
  - **Send a message:** as before, plus a new "Custom decks or games (Adigeni)" topic and an "Also add me to the updates list" box.
- **"A publication of Adigeni LLC"** section on the contact page: built by Tim Gick, the Colonel of Cards; published by Adigeni, an SDVOSB creative studio. Buttons: Visit Adigeni (adigenigroup.com) and Shop Colonel of Cards.
- Every page footer now reads "A publication of Adigeni LLC" (linked), and the sitemap adds Adigeni LLC under Colonel of Cards. "Contact us" is renamed "Contact & updates".
- GA4: `updates_signup` (interests); Adigeni links carry `utm_source=drawyourmos`.

## v4.7.1 · 2 Dec 2026 (contact page)

- **"Contact us" now works.** The sitemap link was a `mailto:` that did nothing in browsers without a mail app. It now opens a new **/contact/** page: the address with Copy and Open in mail app buttons, plus a short form (name optional, email, topic, message) with red-box errors.
- New function **`/api/contact`** emails each message to NOTIFY_EMAIL (info@adigenigroup.com) through Resend, with reply going straight to the sender. Each message is also saved to the Netlify form `contact` as a backup.
- GA4: `contact_submit` (topic).

## v4.7 · 2 Dec 2026 (clean sitemap)

- **One clean sitemap on every page** (home, Rank Ladder, mentor page, thank-you page), now five columns: **Draw Your MOS** (logo mark: Home, Become a mentor, Find a mentor, Why I built this, Contact us), Explore, Understand, Colonel of Cards, Legal. Mentor links moved out of Understand; "Find a mentor (MilMentor)" is now just "MilMentor". Three columns on tablets, two on phones.
- **Rank Ladder footer note removed.** The "Codes checked against FY26–FY27 official messages…" text now lives in Terms & sources as **Data notes: Rank Ladder**; the sitemap links to it as "Sources and data notes".
- Rank Ladder "Build my mentor card" button is the gold primary button (was showing as a blue link).

## v4.6 · 2 Dec 2026 (mentor form fixes)

- **No more word caps.** Optional answers were capped at 280 to 800 characters (about 50 to 150 words), so the form stopped typing mid-thought. Every long answer now takes up to 4,000 characters; the Sea Story hint says there's no minimum and no word limit. Every long answer shows a word count, plus characters left near the end.
- **Name is optional.** Email stays required (for the code, the copy of the card and introductions).
- **Clear errors.** On "Send my mentor card", every missed required answer gets a red box and a plain reason under it ("Choose one of the options", "That email doesn't look right…"). Each section heading shows "N to fix". A red summary above the button lists every miss; tap one to jump to it. The page scrolls to the first miss, and boxes clear as each one is fixed.
- GA4: `mentor_form_missing` (count).

## v4.5 · 2 Dec 2026 (mentor email confirmation)

- **Mentor cards now confirm the email, same as the Compass report.** "Send my mentor card" emails a 6-digit code (`/api/send-code` with `purpose: 'mentor'`, so the email says "mentor card"). The mentor types the code on the page; a 6th digit submits automatically. "Send a new code" and "Change my email" links.
- **New function `/api/mentor-submit`:** checks the code, then sends two emails through Resend:
  - **To the mentor:** "Your 0302 mentor card is in. Thank you." What happens next (review, introductions per their choice, MilMentor sign-up if they aren't on it yet, change or remove any time) and a full copy of their answers. Reply goes to info@adigenigroup.com.
  - **To NOTIFY_EMAIL (info@adigenigroup.com):** "New verified mentor card: LtCol, 0302 Infantry (open to intros)", every answer grouped by section, and two attachments for building the published cards: `MOS-lastname-date.json` and `MOS-lastname-date.csv` (same columns every time, so they stack into one sheet). Reply goes straight to the mentor.
- Netlify form `sea-story` now also records `verified` (yes/no) and `persona`.
- If the functions aren't available, the form falls back to a plain Netlify form submission marked `verified = no`, like the Compass.
- Thank-you page mentions the emailed copy only after a verified submission (`?v=1`).
- GA4: `mentor_code_sent`; `mentor_card_submit` now carries `verified`.

## v4.4 · 2 Dec 2026 (mentor CTAs)

- **New home-page band "Be someone's Captain Cogan."** (`#mentor-cta`, above the final CTAs): three proof points (10 minutes, persona not name, MilMentor introduction), a big "Build my mentor card →" button, an example 0302 mentor card that links to the four examples, and "Send to an officer you know" (native share, or copies the link; `?src=officer_share`).
- Every "Become a mentor" path now goes to `/share-your-story/` with a `?src=` tag: hero button, mobile menu (new item), final strip, Tim's story (new CTA box), Mentors page hero card and teal band (the old `mailto:` "Share your story" button is gone), footer CTA row (new teal button), footer sitemap ("Become a mentor").
- Field guide MOS cards and Rank Ladder MOS cards: "Wear/Hold 0302? Build the mentor card →" with `?mos=`, which pre-fills the primary MOS on the mentor form.
- Rank Ladder: teal mentor band above the OSO band and a "Become a mentor" footer button.
- GA4: `become_mentor_click` (with `from`), `mentor_share_click`.

## v4.3 · 2 Dec 2026

- **Become a Compass mentor** (`/share-your-story/`): mentor intake built on the questions a TBS lieutenant actually asked (Dec 2026 call). Click through 4 example mentor cards (one per suit) with Snapshot, Day to day, Stories and Advice tabs; "What lieutenants ask" chips jump to the answer on the card. The form is grouped by those questions (first tour, schools and duty stations, stories, advice), with a live preview of the officer's own card, a MilMentor sign-up step, an introduction opt-in for matching with lieutenants, persona-only credit by default, and publish and OPSEC consent. Submissions go to the Netlify form `sea-story`; thank-you page at `/share-your-story/thanks/`. Use `?src=` to tag shared links.
- Footer sitemap (main page, Rank Ladder, Share your story and its thank-you page) links to the new page; the new pages use the same sitemap footer.

- Rank Ladder: 4402 Judge Advocate and 4411 Military Judge now sit on the Law track only (no longer under Ground). Ground officers reach them through FLEP, whose "Leads to" chip switches to Law. Colonel MOSs (8040) no longer shown on Law (judge advocates stay 4402). 7377 WTI Unmanned colored as Air.
- Board cards (FLEP, FAB, etc.) can link across contracts in "Comes from" / "Leads to".
- Link scrub: fixed two dead MCRC links (officer selection, officer programs); removed two dead source links (MARFORRES article, VMI article).
- Mentor page: removed the broken "Copy the script ↓" link (the "Copy message" button stays).
- Click-through test: all 703 card and chip clicks across 28 contract × rank views pass; every internal link on every main-site view checked.

## v4.2 · 2 Dec 2026

- **Rank Ladder fix:** switching contract (Air, Law, Reserve) or rank now moves the pathway panel to a card that's actually open on that contract and rank. It no longer keeps showing a Ground card (such as 0302 Infantry with "Ground contract" chips). "Comes from" and "Leads to" chips only list pathways on the selected contract. Checked for all 28 contract × rank combinations.
- **Rank Ladder footer:** the long disclaimer block is replaced with the same sitemap footer as the main page (Explore, Understand, Colonel of Cards, Legal), plus a two-line source note. Sitemap links go back to the matching main-page sections.

## v4.1 · 2 Dec 2026 (mobile)

- **Hero compass works on phones:** drag anywhere on the dial to swing the needle (touch and pen); tapping a field still works. Mouse hover on desktop is unchanged. New GA event `compass_drag`.
- **Tighter phone layout (600px and below; desktop unchanged):** home page about 21% shorter (8,020 → 6,316px on an iPhone 13).
  - Hero: shorter lede, primary button full width with the two mentor buttons side by side, "Built for" pills hidden, smaller compass.
  - Sample report shows the five-card hand only (radar and fit bars hidden on phones).
  - Report features, field guide tiles: compact two-column grids, decorative icons hidden.
  - Smaller section padding and headings; smaller mini-hand and final cards.

## v4.0 · 2 Dec 2026

- **New page: Rank Ladder MOS Explorer** at `/rank-ladder/`. Pick a contract (Ground, Air, Law, Reserve), tap a rank (OC to Col) and see every officer MOS open at that grade, with pathways and sources (FY26–FY27 MARADMINs, as of 2 Dec 2026).
- Rank insignia artwork in `rank-ladder/ranks/o1.png` to `o6.png`.
- **Visual reconciliation:** the Rank Ladder now uses the main site's tokens and type: navy `#151D21`, gold `#C4AB70`, paper `#EDF0E9`, teal `#477C80`, same light/dark values for background, ink, card and line; Barlow Condensed for headings, Inter for text. Pathway colours (ground, air, law, reserve) are specific to the explorer.
- Same GA4 rules as the main page (drawyourmos.com only, `dym-ga-optout`, Global Privacy Control). New events: `rank_ladder_rank`, `rank_ladder_track`, `rank_ladder_card`.
- Main page: Rank Ladder links added to the mobile menu, the Field Guide section bar and the footer sitemap. Version shown as v4.0.

## v3.9 · 1 Dec 2026

- Report as PDF download and email, page 6 fix, stepper lines, one mentorship section.
- Netlify functions: `send-report` (emails the PDF), `verify-code` returns a report token.

## v3.8

- Mentors page, mentor/mentee CTAs, 0203 From the field, report page 6.
