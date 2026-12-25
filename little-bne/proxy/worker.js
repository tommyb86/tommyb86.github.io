// Little BNE live-data proxy (Cloudflare Worker).
// The free ADS-B feeds don't allow calls from other websites (no CORS header),
// so this forwards one fixed request (aircraft within 30 NM of Brisbane Airport)
// and adds the header. It only ever fetches that one URL, so it can't be used
// as an open proxy. Deploy it, then put its URL in index.html as LITTLE_BNE_PROXY.
const UPSTREAM = 'https://api.adsb.lol/v2/point/-27.3842/153.1175/30';
const ALLOW = ['https://tombawden.dev', 'https://www.tombawden.dev'];

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOW.includes(origin) ? origin : ALLOW[0],
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const r = await fetch(UPSTREAM, { cf: { cacheTtl: 3, cacheEverything: true } });
    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'max-age=3' },
    });
  },
};
