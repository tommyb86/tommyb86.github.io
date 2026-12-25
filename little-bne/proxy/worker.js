// Little BNE live-data proxy (Cloudflare Worker).
// The free ADS-B feeds don't allow calls from other websites (no CORS header),
// so this asks the community feeds listed below for aircraft within 30 NM of
// Brisbane Airport, merges them, and adds the header. POST /routes forwards a route lookup to adsb.lol.
// It only ever calls these fixed URLs, so it can't be used as an open proxy.
const LAT = -27.3842, LON = 153.1175, NM = 30;
const FEEDS = [
  `https://api.adsb.lol/v2/point/${LAT}/${LON}/${NM}`,
  // adsb.fi and airplanes.live refuse requests from Cloudflare (403), so they aren't used here.
];
const ROUTES = 'https://api.adsb.lol/api/0/routeset';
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
      // GET /routes?cs=QFA512,VOZ930 or POST with adsb.lol's routeset body
      let body;
      if (request.method === 'GET') {
        const cs = (new URL(request.url).searchParams.get('cs') || '').split(',').filter(c => /^[A-Z0-9]{3,8}$/.test(c)).slice(0, 40);
        body = JSON.stringify({ planes: cs.map(c => ({ callsign: c, lat: LAT, lng: LON })) });
      } else body = await request.text();
      if (body.length > 20000) return new Response('too big', { status: 413, headers: cors });
      let r, txt;
      try { r = await fetch(ROUTES, { method: 'POST', body, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' } }); txt = await r.text(); }
      catch (e) { txt = JSON.stringify({ error: String(e && e.message || e) }); }
      if (new URL(request.url).searchParams.get('debug')) txt = JSON.stringify({ status: r && r.status, sent: body, got: (txt || '').slice(0, 2000) });
      return new Response(txt || '[]', { status: r && r.ok ? 200 : 502, headers: { ...cors, 'Content-Type': 'application/json' } });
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
