# Changelog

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
