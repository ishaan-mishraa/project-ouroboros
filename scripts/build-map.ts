// Draws the world as dots, with no borders, and works out where each country sits on it.
// Usage: npx tsx scripts/build-map.ts <folder with the Natural Earth files>
//   ne_110m_land.geojson, ne_50m_populated_places_simple.geojson (naturalearthdata.com, public domain)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { canonicalActor } from "../lib/actors";

type Ring = [number, number][];
const folder = process.argv[2];
if (!folder) throw new Error("Give the folder with the Natural Earth files");
const read = (name: string) => JSON.parse(readFileSync(join(folder, name), "utf8"));

const WIDTH = 1040;
const STEP = 8.4;
const TOP = 80; // degrees north
const BOTTOM = -56;

// Equal Earth: continents keep their true relative size.
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796];
const M = Math.sqrt(3) / 2;
const poly = (t: number) => A1 + 3 * A2 * t ** 2 + t ** 6 * (7 * A3 + 9 * A4 * t ** 2);
const fy = (t: number) => t * (A1 + A2 * t ** 2 + t ** 6 * (A3 + A4 * t ** 2));
const rad = Math.PI / 180;
const raw = (lon: number, lat: number) => {
  const t = Math.asin(M * Math.sin(lat * rad));
  return { x: (lon * rad * Math.cos(t)) / (M * poly(t)), y: fy(t) };
};
const scale = WIDTH / (2 * raw(180, 0).x);
const top = raw(0, TOP).y;
const HEIGHT = Math.round((top - raw(0, BOTTOM).y) * scale);
const project = (lon: number, lat: number) => {
  const p = raw(lon, lat);
  return { x: p.x * scale + WIDTH / 2, y: (top - p.y) * scale };
};
const unproject = (px: number, py: number) => {
  const y = top - py / scale;
  let t = y;
  for (let i = 0; i < 12; i++) t -= (fy(t) - y) / poly(t);
  return { lon: (M * ((px - WIDTH / 2) / scale) * poly(t)) / Math.cos(t) / rad, lat: Math.asin(Math.sin(t) / M) / rad };
};

const land: Ring[][] = read("ne_110m_land.geojson").features.flatMap((f: { geometry: { type: string; coordinates: Ring[] | Ring[][] } }) =>
  f.geometry.type === "Polygon" ? [f.geometry.coordinates as Ring[]] : (f.geometry.coordinates as Ring[][]),
);
const inside = (lon: number, lat: number, ring: Ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i]!, ring[j]!];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const onLand = (lon: number, lat: number) => land.some(([outer, ...holes]) => inside(lon, lat, outer!) && !holes.some((h) => inside(lon, lat, h)));

let dots = "";
let n = 0;
for (let row = 0, y = STEP / 2; y < HEIGHT; row++, y += STEP * 0.866) {
  for (let x = row % 2 ? STEP : STEP / 2; x < WIDTH; x += STEP) {
    const { lon, lat } = unproject(x, y);
    if (Math.abs(lon) > 180 || !Number.isFinite(lat) || !onLand(lon, lat)) continue;
    dots += `M${Math.round(x)} ${y.toFixed(1)}h0`;
    n++;
  }
}

// Countries sit at their capital, unless the middle of the country is clearer on a small map.
const PLACES: Record<string, [number, number]> = {
  "united-states": [-98, 39.5], canada: [-106, 56], brazil: [-52, -11], australia: [134, -25], israel: [34.8, 31.2], palestine: [35.3, 32.1], india: [78.5, 23],
  china: [104, 36], "south-africa": [24, -29.5], "european-union": [4.4, 50.8], nato: [4.4, 50.9], "international-criminal-court": [4.3, 52.1], "international-court-of-justice": [4.3, 52.1],
  "united-nations": [-74, 40.7], "world-health-organization": [6.1, 46.2], "international-atomic-energy-agency": [16.4, 48.2], "world-trade-organization": [6.1, 46.2], "international-monetary-fund": [-77, 38.9],
  "african-union": [38.7, 9], nauru: [166.9, -0.5], "arab-league": [31.2, 30],
};
const NAMES: Record<string, string> = { "Congo (Kinshasa)": "DR Congo", "Congo (Brazzaville)": "Republic of the Congo", "The Gambia": "Gambia", "The Bahamas": "Bahamas" };
const places: Record<string, [number, number]> = {};
for (const { properties: p } of read("ne_50m_populated_places_simple.geojson").features) {
  if (!String(p.featurecla).startsWith("Admin-0 capital")) continue;
  const slug = canonicalActor(NAMES[p.adm0name] ?? p.adm0name)?.slug;
  if (slug && (!places[slug] || p.featurecla === "Admin-0 capital")) places[slug] = [p.longitude, p.latitude];
}
const out = Object.fromEntries(Object.entries({ ...places, ...PLACES }).sort(([a], [b]) => a.localeCompare(b)).map(([slug, [lon, lat]]) => {
  const { x, y } = project(lon, lat);
  return [slug, [Math.round(x), Math.round(y)]];
}));
writeFileSync("data/world.json", `${JSON.stringify({ width: WIDTH, height: HEIGHT, dots, places: out })}\n`);
console.log(`${n} dots, ${Object.keys(out).length} places, ${WIDTH}×${HEIGHT}`);
