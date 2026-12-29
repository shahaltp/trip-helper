// Collects tourist spots in India from Wikidata and writes site/data.json.
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { STATES } from "./site/states.js";

const UA = { "User-Agent": "IndiaTripHelper/0.1 (https://github.com/shahaltp/trip-helper)" };
// Order matters: a place that fits several kinds gets the first one.
export const KINDS = [
  ["Waterfall", "nature", "Q34038"], ["Beach", "nature", "Q40080"], ["Cave", "history", "Q35509"], ["Fort", "history", "Q57821"],
  ["Palace", "history", "Q16560"], ["Zoo", "fun", "Q43501"], ["Amusement park", "fun", "Q194195"], ["Garden", "fun", "Q1107656"],
  ["Dam", "nature", "Q12323"], ["Nature reserve", "nature", "Q473972"], ["Lake", "nature", "Q23397"], ["Island", "nature", "Q23442"],
  ["Mountain", "nature", "Q8502"], ["Hill", "nature", "Q54050"], ["Monument", "history", "Q4989906"], ["Place of worship", "worship", "Q1370598"],
  ["Historic site", "history", "Q839954"], ["Museum", "fun", "Q33506"], ["Park", "fun", "Q22698"], ["Hill station", "nature", "Q2393184"], ["Attraction", "fun", "Q570116"],
];
// Closed to visitors by law, or not a place to visit.
export const SKIP = new Set(["North Sentinel Island", "Line of Control", "Line of Actual Control", "Sriharikota", "Siachen Glacier", "Abdul Kalam Island"]);
const inIndia = (lat, lon) => lat > 6 && lat < 37.5 && lon > 68 && lon < 97.5;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, tries = 4) {
  for (let i = 1; ; i++) {
    const r = await fetch(url, { headers: { ...UA, Accept: "application/json" }, signal: AbortSignal.timeout(90000) }).catch((e) => ({ ok: false, status: e.name }));
    if (r.ok) return r.json();
    if (i === tries) throw new Error(`${new URL(url).host} answered ${r.status}`);
    await sleep(15000 * i);
  }
}

/** rows: [kindIndex, [{title, lat, lon, links}]] in KINDS order. */
export function merge(rows) {
  const spots = new Map();
  for (const [kind, list] of rows)
    for (const { title, lat, lon, links } of list) {
      if (spots.has(title) || SKIP.has(title) || !inIndia(lat, lon) || /^List of/.test(title)) continue;
      const k = /Railway$/.test(title) ? KINDS.length - 1 : kind;
      spots.set(title, [title, +lat.toFixed(4), +lon.toFixed(4), k, links]);
    }
  return [...spots.values()].sort((a, b) => b[4] - a[4]);
}

async function kindRows(id) {
  const q = `SELECT ?t (SAMPLE(?c) AS ?co) (SAMPLE(?s) AS ?sl) WHERE { ?i wdt:P31/wdt:P279* wd:${id}; wdt:P17 wd:Q668; wdt:P625 ?c; wikibase:sitelinks ?s. ?a schema:about ?i; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t. } GROUP BY ?t`;
  const j = await getJson("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q));
  return j.results.bindings.flatMap((b) => {
    const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(b.co.value);
    return m ? [{ title: b.t.value, lat: +m[2], lon: +m[1], links: +b.sl.value }] : [];
  });
}

async function areas() {
  const all = Object.entries(STATES).flatMap(([state, s]) => s.split("|").map((title) => [title, state])), out = [];
  for (let i = 0; i < all.length; i += 40) {
    const part = all.slice(i, i + 40);
    const j = await getJson("https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=coordinates&colimit=max&titles=" + encodeURIComponent(part.map((p) => p[0]).join("|")));
    const to = Object.fromEntries([...(j.query.normalized || []), ...(j.query.redirects || [])].map((r) => [r.from, r.to]));
    const page = Object.fromEntries(j.query.pages.map((p) => [p.title, p]));
    for (const [title, state] of part) {
      let t = title; for (let n = 0; to[t] && n < 5; n++) t = to[t];
      const c = page[t]?.coordinates?.[0];
      if (c && inIndia(c.lat, c.lon)) out.push([title, state, +c.lat.toFixed(4), +c.lon.toFixed(4)]);
      else console.log("No position for", title);
    }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const rows = [];
  for (const [i, [name, , id]] of KINDS.entries()) { const list = await kindRows(id); console.log(name, list.length); rows.push([i, list]); await sleep(2000); }
  const spots = merge(rows), places = await areas();
  if (spots.length < 3000 || places.length < 200) throw new Error(`Only ${spots.length} spots and ${places.length} areas. Nothing was published.`);
  await writeFile(new URL("site/data.json", import.meta.url), JSON.stringify({ updated: new Date().toISOString(), kinds: KINDS.map(([n, g]) => [n, g]), areas: places, spots }));
  console.log(spots.length, "spots,", places.length, "areas");
}
