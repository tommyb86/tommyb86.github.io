// Little BNE live-data proxy (Cloudflare Worker).
// The free ADS-B feeds don't allow calls from other websites (no CORS header),
// so this asks the community feeds listed below for aircraft within 30 NM of
// Brisbane Airport, merges them, and adds the header. GET /routes looks up where flights are going (adsbdb.com).
// It only ever calls these fixed URLs, so it can't be used as an open proxy.
const LAT = -27.3842, LON = 153.1175, NM = 60;
const FEEDS = [
  `https://api.adsb.lol/v2/point/${LAT}/${LON}/${NM}`,
  // adsb.fi and airplanes.live refuse requests from Cloudflare (403), so they aren't used here.
];
const ALLOW = ['https://tombawden.dev', 'https://www.tombawden.dev'];

const status = [];
async function feed(url, i) {
  try {
    const r = await fetch(url, { cf: { cacheTtl: 3, cacheEverything: true } });
    status[i] = r.status;
    if (!r.ok) return [];
    const j = await r.json();
    return j.ac || j.aircraft || [];
  } catch (e) { status[i] = String(e && e.message || e).slice(0, 80); return []; }
}

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOW.includes(origin) ? origin : ALLOW[0],
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const path = new URL(request.url).pathname;
    if (path === '/routes') {
      // GET /routes?cs=QFA512,VOZ930 -> [{callsign, _airport_codes_iata:'SYD-BNE', cities:{SYD:'Sydney',...}}]
      // Routes come from adsbdb.com (free, no key) and are cached at Cloudflare for a day.
      const cs = (new URL(request.url).searchParams.get('cs') || '').split(',').filter(c => /^[A-Z0-9]{3,8}$/.test(c)).slice(0, 30);
      const out = await Promise.all(cs.map(async c => {
        try {
          const r = await fetch(`https://api.adsbdb.com/v0/callsign/${c}`, { cf: { cacheTtl: 86400, cacheEverything: true } });
          if (!r.ok) return null;
          const fr = (await r.json()).response?.flightroute; if (!fr) return null;
          const o = fr.origin, d = fr.destination; if (!o?.iata_code || !d?.iata_code) return null;
          return { callsign: c, _airport_codes_iata: o.iata_code + '-' + d.iata_code, cities: { [o.iata_code]: o.municipality || o.name, [d.iata_code]: d.municipality || d.name }, cc: { [o.iata_code]: o.country_iso_name, [d.iata_code]: d.country_iso_name } };
        } catch { return null; }
      }));
      return new Response(JSON.stringify(out.filter(Boolean)), { headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'max-age=600' } });
    }
    const lists = await Promise.all(FEEDS.map(feed));
    const best = new Map();
    lists.forEach((list, src) => {
      for (const a of list) {
        if (!a || !a.hex || a.lat == null) continue;
        const o = best.get(a.hex);
        if (!o || (a.seen_pos ?? 99) < (o.seen_pos ?? 99)) best.set(a.hex, { ...o, ...a, t: a.t || (o && o.t), r: a.r || (o && o.r) });
      }
    });
    const ac = [...best.values()];
    return new Response(JSON.stringify({ ac, total: ac.length, sources: lists.map(l => l.length), status, now: Date.now() }), {
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'max-age=2' },
    });
  },
};
