/**
 * RETIRED SURFACES (Ted, 2026-12-24)
 * ----------------------------------------------------------------------------
 * OVIX, the signal/risk pages and the travel desk were discontinued. The paid feeds
 * and the alerts are off; the free feeds still write to the database, so both purge
 * crons in vercel.json must keep running. community.wfmlabs.com keeps Tools (and the member
 * pages); its home and every retired page go to the community at community.wfmlabs.org.
 *
 * Page code and data are kept. To restore: drop the path here, put the nav entry
 * back in surface.ts.
 *
 * Imported by next.config.ts, so keep it free of `@/` imports. API routes are
 * deliberately not redirected.
 */
export const COMMUNITY_HOME = 'https://community.wfmlabs.org/'

const TRAVEL_DESK_HOST = 'travelrisk.wfmlabs.com'

/** Each of these, and everything beneath it, is retired on every host. */
export const RETIRED_PATHS = [
  '/roc',
  '/incidents',
  '/signals',
  '/briefs',
  '/compass',
  '/data-sources',
  '/scenarios',
  '/travelrisk',
]

// Temporary (307) on purpose: browsers cache a 308 indefinitely, which would outlive a restore.
const toCommunity = (source: string) => ({
  source,
  destination: COMMUNITY_HOME,
  permanent: false as const,
})

export const retiredRedirects = [
  {
    ...toCommunity('/:path((?!api/|_next/).*)'),
    has: [{ type: 'host' as const, value: TRAVEL_DESK_HOST }],
  },
  toCommunity('/'),
  toCommunity('/globe-home.html'),
  ...RETIRED_PATHS.map((path) => toCommunity(`${path}/:rest*`)),
]
