// Builds src/lib/india-boundary.json, which map blocks (src/scripts/map.ts) use to show India's
// northern boundary as the Survey of India draws it. OpenStreetMap tiles show the Line of Control and
// the Line of Actual Control as borders, and the McMahon Line in Arunachal Pradesh as disputed; Indian
// law expects maps to show the whole of Jammu & Kashmir, Ladakh and Arunachal Pradesh, including the
// areas held by Pakistan and China, as part of India.
//
// Input: india-composite.geojson from the DataMeet community (CC0), compiled to match the official
// boundary of India: https://github.com/datameet/maps/blob/master/Country/india-composite.geojson
//
//   curl -LO https://raw.githubusercontent.com/datameet/maps/master/Country/india-composite.geojson
//   node scripts/india-boundary.mjs india-composite.geojson
//
// Output, all [lng, lat]:
//   region:   India's mainland, clipped to the Kashmir box below and pushed out by a small margin. Base
//             map border lines and province names wholly inside it are hidden.
//   frontier: the boxes below as rings: Kashmir with the Himachal/Uttarakhand frontier, and Sikkim with
//             Arunachal. The tiles merge all disputed lines of a tile into one feature, so disputed
//             lines are hidden in any tile that touches the frontier.
//   outline:  India's boundary inside the frontier, drawn in place of what is hidden.
import fs from 'node:fs'

const BOX = { west: 72.3, east: 80.6, south: 32.2, north: 37.4 } // J&K, Ladakh, PoK, Gilgit-Baltistan, Aksai Chin
const EAST = { west: 77.5, east: 81.3, south: 29.8, north: 32.3 } // Himachal and Uttarakhand with Tibet and Nepal
const NORTHEAST = { west: 88.0, east: 97.6, south: 26.5, north: 29.6 } // Sikkim and Arunachal Pradesh
const TOLERANCE = 0.004 // degrees (~400 m) for simplifying the drawn outline
const REGION_TOLERANCE = 0.02 // coarser: the region is only used to hide lines
const MARGIN = 0.06 // degrees the region is pushed out, so base lines on the boundary are hidden too

const input = process.argv[2]
if (!input) throw new Error('Usage: node scripts/india-boundary.mjs <india-composite.geojson>')
const geo = JSON.parse(fs.readFileSync(input, 'utf8'))
const geom = geo.features?.[0]?.geometry ?? geo
const polygons = geom.type === 'MultiPolygon' ? geom.coordinates : [geom.coordinates]

// The mainland is the polygon with the longest outer ring.
const ring = polygons.map((p) => p[0]).sort((a, b) => b.length - a.length)[0]

// Douglas–Peucker, iterative.
function simplify(points, tol) {
  if (points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [x1, y1] = points[a]
    const [x2, y2] = points[b]
    const dx = x2 - x1
    const dy = y2 - y1
    const len2 = dx * dx + dy * dy
    let max = 0
    let at = -1
    for (let i = a + 1; i < b; i++) {
      // Distance to the segment (a closed ring starts and ends on the same point).
      const [x, y] = points[i]
      const t = len2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2)) : 0
      const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))
      if (d > max) (max = d), (at = i)
    }
    if (max > tol && at > 0) {
      keep[at] = 1
      stack.push([a, at], [at, b])
    }
  }
  return points.filter((_, i) => keep[i])
}

const inBox = (b, [x, y]) => x >= b.west && x <= b.east && y >= b.south && y <= b.north
const inside = (p) => inBox(BOX, p) || inBox(EAST, p) || inBox(NORTHEAST, p)
const round = ([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]

// Where segment p→q crosses the box edge (p inside, q outside or the reverse).
function crossing(p, q) {
  let lo = 0
  let hi = 1
  const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
  const pin = inside(p)
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (inside(at(mid)) === pin) lo = mid
    else hi = mid
  }
  return at(pin ? lo : hi)
}

// Outline: the parts of the boundary inside the box.
const fine = simplify(ring, TOLERANCE)
const lines = []
let current = null
for (let i = 0; i < fine.length; i++) {
  const p = fine[i]
  const prev = fine[i - 1]
  if (inside(p)) {
    if (!current) {
      current = []
      if (prev) current.push(crossing(p, prev))
    }
    current.push(p)
  } else if (current) {
    current.push(crossing(prev, p))
    lines.push(current)
    current = null
  }
}
if (current) lines.push(current)
// The ring is closed, so a line that runs over its start comes out in two pieces: join them.
if (lines.length > 1 && inside(fine[0])) {
  const last = lines.pop()
  lines[0] = [...last.slice(0, -1), ...lines[0]]
}

// Region: the ring clipped to the box (Sutherland–Hodgman), simplified, then pushed outward.
function clip(points) {
  const edges = [
    (p) => p[0] >= BOX.west, (p) => p[0] <= BOX.east, (p) => p[1] >= BOX.south, (p) => p[1] <= BOX.north,
  ]
  const cut = [
    (p, q) => [BOX.west, p[1] + ((q[1] - p[1]) * (BOX.west - p[0])) / (q[0] - p[0])],
    (p, q) => [BOX.east, p[1] + ((q[1] - p[1]) * (BOX.east - p[0])) / (q[0] - p[0])],
    (p, q) => [p[0] + ((q[0] - p[0]) * (BOX.south - p[1])) / (q[1] - p[1]), BOX.south],
    (p, q) => [p[0] + ((q[0] - p[0]) * (BOX.north - p[1])) / (q[1] - p[1]), BOX.north],
  ]
  let out = points.slice(0, -1)
  edges.forEach((keep, e) => {
    const input = out
    out = []
    input.forEach((q, i) => {
      const p = input[(i + input.length - 1) % input.length]
      if (keep(q)) {
        if (!keep(p)) out.push(cut[e](p, q))
        out.push(q)
      } else if (keep(p)) out.push(cut[e](p, q))
    })
  })
  return out
}

let region = simplify([...clip(ring), clip(ring)[0]], REGION_TOLERANCE).slice(0, -1)
// Outward offset along each corner's bisector. Counter-clockwise rings have the outside on the right.
const area = region.reduce((s, p, i) => {
  const q = region[(i + 1) % region.length]
  return s + p[0] * q[1] - q[0] * p[1]
}, 0)
const side = area > 0 ? 1 : -1
region = region.map((p, i) => {
  const a = region[(i + region.length - 1) % region.length]
  const b = region[(i + 1) % region.length]
  const normal = (u, v) => {
    const dx = v[0] - u[0]
    const dy = v[1] - u[1]
    const l = Math.hypot(dx, dy) || 1
    return [(side * dy) / l, (-side * dx) / l]
  }
  const n1 = normal(a, p)
  const n2 = normal(p, b)
  let nx = n1[0] + n2[0]
  let ny = n1[1] + n2[1]
  const l = Math.hypot(nx, ny) || 1
  nx /= l
  ny /= l
  // Sharper corners need a longer push to keep the margin, within reason.
  const cos = Math.max(0.5, nx * n1[0] + ny * n1[1])
  return [p[0] + (nx * MARGIN) / cos, p[1] + (ny * MARGIN) / cos]
})

// Both boxes as one ring (they overlap at 80.6–81.3 °E, 32.2–32.3 °N).
const frontier = [
  [BOX.west, BOX.south], [BOX.west, BOX.north], [BOX.east, BOX.north], [BOX.east, EAST.north], [EAST.east, EAST.north],
  [EAST.east, EAST.south], [EAST.west, EAST.south], [EAST.west, BOX.south], [BOX.west, BOX.south],
]

const out = {
  source: 'India boundary: DataMeet india-composite.geojson (CC0), after the Survey of India. Built by scripts/india-boundary.mjs.',
  region: { type: 'Polygon', coordinates: [[...region, region[0]].map(round)] },
  frontier: [frontier, [[NORTHEAST.west, NORTHEAST.south], [NORTHEAST.west, NORTHEAST.north], [NORTHEAST.east, NORTHEAST.north], [NORTHEAST.east, NORTHEAST.south], [NORTHEAST.west, NORTHEAST.south]]],
  outline: { type: 'MultiLineString', coordinates: lines.map((l) => l.map(round)) },
}
fs.writeFileSync(new URL('../src/lib/india-boundary.json', import.meta.url), JSON.stringify(out))
console.log(`region: ${region.length} points; outline: ${lines.length} line(s), ${lines.reduce((s, l) => s + l.length, 0)} points`)
