# Changelog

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
