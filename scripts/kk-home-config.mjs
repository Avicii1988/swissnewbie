/**
 * THE switch for health-insurance-switch (Krankenkassen-Wechsel) content on the three home pages.
 *
 *   false = hidden on /, /de/, /fr/   (KK pages, URLs, sitemap, links from other pages stay untouched)
 *   true  = shown again
 *
 * After flipping it, run:  node scripts/kk-home.mjs && node scripts/build-header.mjs && npm test
 *
 * Proposed re-show date: Monday 27 September 2027 (KK_HOME_RESHOW_ON).
 * Why: the repo's own switch page (/health-insurance-switch/) cites the 2027 premiums as published by the
 * FOPH/BAG on 29 September 2026, and the regular switch deadline is 30 November. Showing the content again
 * just before next year's premium announcement covers the whole switch window (end of September to
 * 30 November). The exact 2027 announcement date is not in the repo - check bag.admin.ch before then.
 * Before re-showing, update the home banner text (it currently says the 30 November deadline has passed).
 */
export const KK_SWITCH_ON_HOME = false;
export const KK_HOME_RESHOW_ON = '2027-09-27';
