/**
 * GEV emergencies: live 7700 / 7600 / 7500 squawks worldwide, for World Glass.
 *   GET /api/gev-emergencies → { emergencies: [...], meta: { failed } }
 * Free ADS-B from adsb.lol, cached 60 s; no coverage over Russia and parts of Africa and Asia. No database read.
 * Until 2026-12-27 this was part of /api/gev-story-flights, whose paid flight boards were retired.
 */
export const dynamic = 'force-dynamic'
const SQUAWK: Record<string, string> = { '7700': 'emergency', '7600': 'radio failure', '7500': 'hijack' }

async function emergencies(): Promise<{ list: Record<string, unknown>[]; failed: string[] }> {
  const out: Record<string, unknown>[] = [], failed: string[] = [], seen = new Set<string>()
  // sequential, not parallel: adsb.lol answers concurrent bursts with HTTP 420 (rate limit)
  for (const sq of Object.keys(SQUAWK)) await (async () => {
    try {
      const r = await fetch(`https://api.adsb.lol/v2/sqk/${sq}`, { headers: { 'User-Agent': 'WFMLabs-GEV/1.0 (ted@wfmlabs.com)' }, next: { revalidate: 60 }, signal: AbortSignal.timeout(10000) })
      if (!r.ok) { failed.push(`squawk ${sq}: HTTP ${r.status}`); return }
      // one aircraft can appear under more than one squawk query; publish it once
      for (const a of (await r.json()).ac ?? []) if (typeof a.lat === 'number' && !seen.has(a.hex) && seen.add(a.hex)) out.push({
        hex: a.hex, flight: a.flight ? String(a.flight).trim() : null, reg: a.r ?? null, type: a.t ?? null, lat: a.lat, lon: a.lon,
        alt_ft: typeof a.alt_baro === 'number' ? a.alt_baro : null, gs_kt: typeof a.gs === 'number' ? Math.round(a.gs) : null, track: a.track ?? null, squawk: sq, emergency: SQUAWK[sq],
      })
    } catch { failed.push(`squawk ${sq}: unreachable`) }
    await new Promise((r) => setTimeout(r, 400))
  })()
  return { list: out, failed }
}

export async function GET() {
  const { list, failed } = await emergencies()
  return Response.json({ emergencies: list, meta: { failed } }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } })
}
