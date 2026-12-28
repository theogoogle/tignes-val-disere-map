// Reads the public bulletin pages of Tignes and Val d'Isère and writes status.json: what is open, scheduled or closed.
// Exits with an error, and writes nothing, if a page no longer looks as expected, so the map keeps its last good status.
import { writeFile } from 'node:fs/promises';
const STATIONS = {T:'tignes', V:'val-d-isere'}, [, , out = 'status.json'] = process.argv;
const ENT = {amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ', agrave:'à', acirc:'â', eacute:'é', egrave:'è', ecirc:'ê', ccedil:'ç', ocirc:'ô', icirc:'î', iuml:'ï', Egrave:'È', Eacute:'É'};
const text = s => s.replace(/&#x([\da-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m);
// page order: every piece of text, and every picture as <file-name>
const tokens = html => [...html.replace(/<!--[\s\S]*?-->|<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').matchAll(/<img\b[^>]*?\ssrc\s*=\s*["']?([^"'\s>]+)[^>]*>|<[^>]+>|([^<]+)/gi)]
  .map(m => m[1] ? '<' + m[1].split(/[?#]/)[0].split('/').pop().replace(/\.(svg|png|jpe?g|webp)$/i, '') + '>' : m[2] ? text(m[2]).replace(/\s+/g, ' ').trim() : '').filter(Boolean).join(' ');
const items = {lift:{}, piste:{}}, at = [], kinds = {};
for (const [key, station] of Object.entries(STATIONS)) {
  const r = await fetch(`https://bulletinv3.lumiplan.pro/bulletin.php?station=${station}&lang=fr`, {headers:{'user-agent':'tignes-val-disere-map (personal ski map, 2 requests a day; github.com/theogoogle/tignes-val-disere-map)', accept:'text/html'}, signal:AbortSignal.timeout(45000)});
  if (!r.ok) throw Error(`${station}: the bulletin answered ${r.status}`);
  const t = tokens(await r.text()), d = t.match(/(\d\d)\/(\d\d)\/(\d{4}) à (\d\d):(\d\d)/), n = {lift:0, piste:0};
  for (const m of t.matchAll(/<([A-Z0-9_]+)> ([^<]+?)(?: (\d\d:\d\d) - (\d\d:\d\d)(?: ([^<]*?))?)? <([A-Za-z_]+)> <lp_runway_trail_(\w+)>/g)) {
    kinds[m[1]] = (kinds[m[1]] || 0) + 1;
    const kind = /^DOWNHILL/.test(m[1]) ? 'piste' : /LIFT|GONDOLA|CARPET|FUNI|TRAM|CABLE|ROPE/.test(m[1]) || /^(FUNI|TPH|TP|TC|TSD|TS|TK|TAPIS) ?/i.test(m[2]) ? 'lift' : null; if (!kind) continue;
    const o = {s:m[7]}; if (m[3]) { o.a = m[3]; o.z = m[4]; } if (m[5]) o.m = m[5].slice(0, 160); if (/groomed/i.test(m[6])) o.g = /^not/i.test(m[6]) ? 0 : 1;
    items[kind][key + ':' + m[2].trim()] = o; n[kind]++;
  }
  console.log(`${station}: ${d && d[0]}, ${n.piste} pistes, ${n.lift} lifts`);
  if (!d || n.piste < 45 || n.lift < 20) { console.log(t.slice(0, 3000)); throw Error(station + ': the bulletin page does not look as expected, so nothing was saved.'); }
  at.push(`${d[3]}-${d[2]}-${d[1]}T${d[4]}:${d[5]}`);
}
console.log(kinds);
await writeFile(out, JSON.stringify({at:at.sort()[0], items, read:new Date().toISOString()}, null, 1) + '\n');
