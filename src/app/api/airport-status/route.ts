import { getPool } from '@/lib/db'
import { nationwideStop, readFaaPrograms, withNationwide } from '@/lib/faa-programs'

/**
 * Airport squares for World Glass: every registry airport with its live FAA programmes.
 *   GET /api/airport-status → { airports: [{ icao, iata, name, city, country, lat, lon, category, military, faa }], meta }
 * Free data only. Flight delays, cancellations and the Travel Misery Index came from AeroDataBox and were retired on
 * 2026-12-27, so an airport without an FAA programme is "not measured", never "fine".
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [air, faa] = await Promise.all([
      getPool().query(`SELECT icao, iata, name, city, country, lat::double precision AS lat, lon::double precision AS lon,
                              category, (category = 'government') AS military FROM airports ORDER BY icao`),
      readFaaPrograms(),
    ])
    const stop = nationwideStop(faa.wide)
    const airports = air.rows.map((a) => ({ ...a, faa: withNationwide(faa.byIata[a.iata] ?? [], a, stop) }))
    return Response.json(
      { airports, meta: { count: airports.length, with_programme: airports.filter((a) => a.faa.length).length, faa: { checked_at: faa.checked_at, error: faa.error, wide: faa.wide } } },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=300' } },
    )
  } catch (e) {
    console.error('airport-status error:', e)
    return Response.json({ error: 'airport status unavailable' }, { status: 502 })
  }
}
