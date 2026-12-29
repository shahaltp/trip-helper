// Distance, search and trip ordering. No page code here, so it can be tested.
const rad = Math.PI / 180;
export function km(a, b) {
  const x = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export const kmText = (d) => (d < 1 ? "Under 1 km" : `${Math.round(d)} km`);
export const shortName = (t) => t.replace(/ district$/, "").replace(/,.*| \(.*\)$/g, "");
export const key = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "").replace(/([tdkgbpc])h/g, "$1").replace(/oo/g, "u").replace(/ee/g, "i").replace(/w/g, "v").replace(/(.)\1+/g, "$1");
const ALIAS = { calicut: "Kozhikode", trivandrum: "Thiruvananthapuram", cochin: "Kochi", ernakulam: "Kochi", alleppey: "Alappuzha", bangalore: "Bengaluru", mysore: "Mysuru", coorg: "Madikeri", bombay: "Mumbai", madras: "Chennai", calcutta: "Kolkata", delhi: "New Delhi", benares: "Varanasi", ladakh: "Leh", gurugram: "Gurgaon", idukki: "Munnar", havelock: "Swaraj Island" };

/** Looks in the built-in list. Returns {state} or {place} or null. */
export function findLocal(data, states, query) {
  const raw = query.trim().toLowerCase(), k = key(query);
  if (k.length < 2) return null;
  const state = states.find((s) => key(s) === k);
  if (state && !["delhi", "ladakh", "chandigarh"].includes(raw)) return { state };
  const alias = ALIAS[raw];
  const area = data.areas.find((a) => (alias ? shortName(a[0]) === alias : key(shortName(a[0])) === k || key(a[0]) === k));
  if (area) return { place: { name: shortName(area[0]), area: area[1], lat: area[2], lon: area[3] } };
  const spot = data.spots.find((s) => key(s[0]) === k);
  return spot ? { place: { name: spot[0], area: "", lat: spot[1], lon: spot[2] } } : null;
}

/** Spots around a place. Fame counts most; places of worship rank a little lower so they do not fill the list. */
export function around(data, at, { radius = 50, group = "all", sort = "popular" } = {}) {
  const out = [];
  for (const [title, lat, lon, k, links] of data.spots) {
    if (Math.abs(lat - at.lat) > radius / 110) continue;
    const [kind, g] = data.kinds[k], d = km(at, { lat, lon });
    if (d > radius || (group !== "all" && g !== group)) continue;
    out.push({ title, lat, lon, kind, km: d, score: links * (g === "worship" && group === "all" ? 0.6 : 1) });
  }
  return out.sort(sort === "near" ? (a, b) => a.km - b.km : (a, b) => b.score - a.score || a.km - b.km);
}

/** Visits the nearest unvisited stop each time. */
export function order(start, stops) {
  const left = [...stops], out = []; let at = start || left[0], total = 0;
  while (left.length) {
    let i = 0; for (let j = 1; j < left.length; j++) if (km(at, left[j]) < km(at, left[i])) i = j;
    const [s] = left.splice(i, 1), leg = km(at, s); total += leg; out.push({ ...s, leg }); at = s;
  }
  return { stops: out, total };
}
const pt = (p) => `${p.lat},${p.lon}`;
export const mapLink = (p) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${p.title}, India`);
export function routeLink(start, stops) {
  const all = start ? [start, ...stops] : stops, q = new URLSearchParams({ api: "1", origin: pt(all[0]), destination: pt(all.at(-1)), travelmode: "driving" });
  if (all.length > 2) q.set("waypoints", all.slice(1, -1).map(pt).join("|"));
  return "https://www.google.com/maps/dir/?" + q;
}
/** Drops brackets that only hold pronunciation or other scripts. */
export const tidy = (t) => t.replace(/\s*\((?=[^)]*(?:[^\x00-\u024f–—’‘“”°²]|pronoun|IPA|lit\.))[^()]*\)/g, "").replace(/\s+/g, " ").replace(/ ,/g, ",").trim();
