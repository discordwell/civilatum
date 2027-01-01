// tsx src/streamer/world/alp/stands.check.ts [floats | deep | through | all] [part of a name] [how many of each]: what on the alp hangs in the air, what only lies on the ground that should be in it, and what comes up through a floor.
// It listens while the places set their things down, so each row says which line of code put it there. What an actor draws it does not see.
//   floats    a piece that touches neither the ground nor anything that does (HOLDS); `gap`: how far it is down to whatever is under it
//   deep      what stands in the ground: how much of its height is under it, and how wide its foot is where it goes in, of all its width (1: it goes straight down; below 0.5 it stands on a point)
//   through   what goes through the boards of a bridge or any other floor of wood, and the land where it stands higher than they do
import { atIn, FLOATS, Sink, type Frame } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { heightAt } from '../solid'
import type { Place, Prop, Site, V3 } from '../types'
import { yardAt, ALL as PLANTS } from './flora/stands'
import { alp } from './map'
import { ALP } from './stuff'

/** So near to one another two pieces hold each other: a shingle on its lath, a drop on its thread. */
const HOLDS = 0.1
/** What goes down through the clouds stands on something down there: the needle. */
const CLOUDS = -25
/** What hangs over the ground by less than this nobody sees; and a piece smaller than that, neither. */
const SEEN = 0.02, SMALL = 0.12
/** What has been sown, washed up or dropped, and not set there by hand. */
const SOWN = /pebble|stone|boulder|cobble|sedge|fern|marigold|butterbur|reed|nettle|bracken|clods|straw|mushroom|grain|fallen|hay/
const STONY: readonly number[] = [ALP.rock, ALP.soil, ALP.wall]

interface Piece { line: string; who: string; name: string; /** Nine numbers a triangle. */ t: Float32Array; low: number[]; high: number[]; held: boolean; floor: boolean; /** A stone, or something one bumps into: that has to be in the ground. */ heavy: boolean }
const pieces: Piece[] = [], apart = new Map<string, number>()

/** Where in the code of the alp that was: the file and the line, and who had called that. */
function said(): string {
  const at = (new Error().stack ?? '').split('\n').flatMap((l) => { const m = /world\/(alp\/[^:)]+\.ts|cast\/[^:)]+\.ts):(\d+)/.exec(l); return m && !m[1]!.endsWith('stands.check.ts') ? [`${m[1]!.replace(/^alp\/(places\/)?/, '').replace('.ts', '')}:${m[2]}`] : [] })
  return at.filter((a, i) => a !== at[i - 1]).slice(0, 2).join(' < ')
}
/** The corners of a sink as pieces that hang together. */
function cut(d: Float32Array, n: number): Float32Array[] {
  const many = n / FLOATS, ids = new Map<string, number>(), up: number[] = [], of = new Int32Array(many)
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i }
  for (let i = 0; i < many; i++) {
    const k = `${Math.round(d[i * FLOATS]! * 500)},${Math.round(d[i * FLOATS + 1]! * 500)},${Math.round(d[i * FLOATS + 2]! * 500)}`
    let id = ids.get(k)
    if (id === undefined) { ids.set(k, (id = up.length)); up.push(id) }
    of[i] = id
    if (i % 3) up[top(id)] = top(of[i - 1]!)
  }
  const lists = new Map<number, number[]>()
  for (let i = 0; i < many; i += 3) { const k = top(of[i]!), l = lists.get(k); if (l) l.push(i); else lists.set(k, [i]) }
  return [...lists.values()].map((list) => { const t = new Float32Array(list.length * 9); list.forEach((i, j) => { for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) t[j * 9 + c * 3 + a] = d[(i + c) * FLOATS + a]! }); return t })
}
function keep(p: Omit<Piece, 'low' | 'high' | 'held'>): void {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < p.t.length; i++) { const v = p.t[i]!, a = i % 3; if (v < low[a]!) low[a] = v; if (v > high[a]!) high[a] = v }
  pieces.push({ ...p, low, high, held: false })
}
const ofProp = new Map<Prop, Float32Array>(), stony = new Set<Prop>()
function shapeOf(prop: Prop): Float32Array {
  let t = ofProp.get(prop)
  if (t) return t
  const s = new Sink()
  prop.draw(s)
  // (A figure, and what a prop has of its own in the air, is its maker's: here it is one thing.)
  const all = cut(s.data, s.n)
  apart.set(prop.id, all.length)
  t = new Float32Array(all.reduce((n, p) => n + p.length, 0))
  if (STONY.includes(s.data[FLOATS - 1]!)) stony.add(prop)
  let at = 0
  for (const p of all) { t.set(p, at); at += p.length }
  ofProp.set(prop, t)
  return t
}
function moved(t: Float32Array, f: Frame): Float32Array {
  const out = new Float32Array(t.length)
  for (let i = 0; i < t.length; i += 3) { const p = atIn(f, [t[i]!, t[i + 1]!, t[i + 2]!]); out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2] }
  return out
}
const listens = (site: Site, who: string): Site => ({
  ...site,
  draw(shape, how = {}) {
    const line = said()
    site.draw(how.solid === 'only' ? shape : function* (s) {
      const g = shape(s)
      if (g) yield* g
      for (const t of cut(s.data, s.n)) keep({ line, who, name: '', t, floor: how.floor === 'wood' && !!how.solid, heavy: !!how.solid || STONY.includes(s.data[FLOATS - 1]!) })
    }, how)
  },
  put(prop, x, z, how) {
    const f = site.put(prop, x, z, how)
    keep({ line: said(), who, name: prop.id, t: moved(shapeOf(prop), f), floor: prop.floor === 'wood' && !!prop.solid, heavy: !!prop.solid || stony.has(prop) })
    return f
  },
})
const heard = (p: Place): Place => ({ ...p, ...(p.build && { build: (s) => p.build!(listens(s, p.id)) }), ...(p.more && { more: (s) => p.more!(listens(s, p.id)) }) })

const [what = 'all', only = '', many = '3'] = process.argv.slice(2)
const w = buildNow({ ...alp, places: alp.places.map(heard) }), ground = (x: number, z: number): number => heightAt(w.land, x, z)
console.log(`${pieces.length} pieces, ${Math.round(pieces.reduce((n, p) => n + p.t.length / 9, 0) / 1000)} thousand triangles`)

// ---- what holds what
const SQUARE = 4, squares = new Map<number, number[]>()
const each = (low: readonly number[], high: readonly number[], f: (key: number) => void): void => { for (let i = Math.floor((low[0]! - HOLDS) / SQUARE); i <= Math.floor((high[0]! + HOLDS) / SQUARE); i++) for (let j = Math.floor((low[2]! - HOLDS) / SQUARE); j <= Math.floor((high[2]! + HOLDS) / SQUARE); j++) f((i + 512) * 1024 + j + 512) }
pieces.forEach((p, n) => each(p.low, p.high, (k) => { const l = squares.get(k); if (l) l.push(n); else squares.set(k, [n]) }))
const meets = (a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): boolean => [0, 1, 2].every((i) => a[i]! - HOLDS <= d[i]! && b[i]! + HOLDS >= c[i]!)
/** The triangles of one that come near a box. */
const about = (t: Float32Array, low: readonly number[], high: readonly number[]): number[] => {
  const out: number[] = []
  for (let i = 0; i < t.length; i += 9) {
    let near = true
    for (let a = 0; a < 3 && near; a++) near = Math.min(t[i + a]!, t[i + 3 + a]!, t[i + 6 + a]!) - HOLDS <= high[a]! && Math.max(t[i + a]!, t[i + 3 + a]!, t[i + 6 + a]!) + HOLDS >= low[a]!
    if (near) out.push(i)
  }
  return out
}
/** How far a point is from a triangle. */
function off(px: number, py: number, pz: number, t: Float32Array, i: number): number {
  const ax = t[i]!, ay = t[i + 1]!, az = t[i + 2]!, ux = t[i + 3]! - ax, uy = t[i + 4]! - ay, uz = t[i + 5]! - az, vx = t[i + 6]! - ax, vy = t[i + 7]! - ay, vz = t[i + 8]! - az, wx = px - ax, wy = py - ay, wz = pz - az
  const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, d = uu * vv - uv * uv
  let [s, r] = d > 1e-14 ? [(vv * wu - uv * wv) / d, (uu * wv - uv * wu) / d] : [-1, -1]
  if (s < 0 || r < 0 || s + r > 1) {
    const on = (k: number): number => Math.min(1, Math.max(0, k)), three = [[on(wu / (uu || 1)), 0], [0, on(wv / (vv || 1))], (() => { const k = on((wv - wu + uu - uv) / (uu - 2 * uv + vv || 1)); return [1 - k, k] })()] as const
    let best = Infinity
    for (const [a, b] of three) { const q = Math.hypot(wx - ux * a - vx * b, wy - uy * a - vy * b, wz - uz * a - vz * b); if (q < best) { best = q; s = a; r = b } }
    return best
  }
  return Math.hypot(wx - ux * s - vx * r, wy - uy * s - vy * r, wz - uz * s - vz * r)
}
/** Whether the line from corner to corner of one goes through a triangle of the other. */
function goes(t: Float32Array, i: number, u: Float32Array, j: number): boolean {
  const ax = u[j]!, ay = u[j + 1]!, az = u[j + 2]!, e1x = u[j + 3]! - ax, e1y = u[j + 4]! - ay, e1z = u[j + 5]! - az, e2x = u[j + 6]! - ax, e2y = u[j + 7]! - ay, e2z = u[j + 8]! - az
  for (let c = 0; c < 3; c++) {
    const a = i + c * 3, b = i + ((c + 1) % 3) * 3, dx = t[b]! - t[a]!, dy = t[b + 1]! - t[a + 1]!, dz = t[b + 2]! - t[a + 2]!
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz
    if (Math.abs(det) < 1e-12) continue
    const sx = t[a]! - ax, sy = t[a + 1]! - ay, sz = t[a + 2]! - az, s = (sx * px + sy * py + sz * pz) / det
    if (s < 0 || s > 1) continue
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, r = (dx * qx + dy * qy + dz * qz) / det, k = (e2x * qx + e2y * qy + e2z * qz) / det
    if (r >= 0 && s + r <= 1 && k >= 0 && k <= 1) return true
  }
  return false
}
function touch(a: Piece, b: Piece): boolean {
  const low = [0, 1, 2].map((i) => Math.max(a.low[i]!, b.low[i]!) - HOLDS), high = [0, 1, 2].map((i) => Math.min(a.high[i]!, b.high[i]!) + HOLDS), p = about(a.t, low, high), q = p.length ? about(b.t, low, high) : []
  for (const i of p) for (const j of q) {
    let near = true
    for (let k = 0; k < 3 && near; k++) near = Math.min(a.t[i + k]!, a.t[i + 3 + k]!, a.t[i + 6 + k]!) - HOLDS <= Math.max(b.t[j + k]!, b.t[j + 3 + k]!, b.t[j + 6 + k]!) && Math.max(a.t[i + k]!, a.t[i + 3 + k]!, a.t[i + 6 + k]!) + HOLDS >= Math.min(b.t[j + k]!, b.t[j + 3 + k]!, b.t[j + 6 + k]!)
    if (!near) continue
    for (let c = 0; c < 9; c += 3) if (off(a.t[i + c]!, a.t[i + c + 1]!, a.t[i + c + 2]!, b.t, j) < HOLDS || off(b.t[j + c]!, b.t[j + c + 1]!, b.t[j + c + 2]!, a.t, i) < HOLDS) return true
    if (goes(a.t, i, b.t, j) || goes(b.t, j, a.t, i)) return true
  }
  return false
}
for (const p of pieces) for (let i = 0; i < p.t.length && !p.held; i += 3) p.held = p.t[i + 1]! < ground(p.t[i]!, p.t[i + 2]!) + SEEN || p.t[i + 1]! < CLOUDS
const hangs = new Set(pieces.flatMap((p, n) => (p.held ? [] : [n]))), next = new Map<number, number[]>()
const link = (a: number, b: number): void => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]) }
const held: number[] = []
for (const n of hangs) {
  const p = pieces[n]!, asked = new Set<number>([n])
  each(p.low, p.high, (k) => { for (const m of squares.get(k)!) {
    // (Held or not, whoever hangs on it has to be noted.)
    if (asked.has(m) || (hangs.has(m) ? m < n : p.held)) continue
    asked.add(m)
    const q = pieces[m]!
    if (!meets(p.low, p.high, q.low, q.high) || !touch(p, q)) continue
    if (hangs.has(m)) { link(n, m); link(m, n) } else p.held = true
  } })
  if (p.held) held.push(n)
}
for (let n = held.pop(); n !== undefined; n = held.pop()) for (const m of next.get(n) ?? []) if (!pieces[m]!.held) { pieces[m]!.held = true; held.push(m) }

// ---- what it says
/** How far it is to the nearest thing that stands: what hangs on a wall hangs on a nail. */
function beside(p: Piece): string {
  let best = 3
  const [lo, hi] = [p.low.map((v) => v - best), p.high.map((v) => v + best)], asked = new Set<number>()
  each(lo, hi, (k) => { for (const m of squares.get(k) ?? []) {
    const q = pieces[m]!
    if (q === p || !q.held || asked.has(m)) continue
    asked.add(m)
    if ([0, 1, 2].some((i) => q.low[i]! > p.high[i]! + best || q.high[i]! < p.low[i]! - best)) continue
    const t = about(q.t, p.low.map((v) => v - best), p.high.map((v) => v + best))
    for (let i = 0; i < p.t.length; i += 3 * Math.max(1, Math.ceil(p.t.length / 600))) for (const j of t) best = Math.min(best, off(p.t[i]!, p.t[i + 1]!, p.t[i + 2]!, q.t, j))
  } })
  return best < 3 ? best.toFixed(2) : 'far'
}
const size = (p: Piece): number => Math.max(p.high[0]! - p.low[0]!, p.high[1]! - p.low[1]!, p.high[2]! - p.low[2]!)
const middle = (p: Piece): V3 => [(p.low[0]! + p.high[0]!) / 2, p.low[1]!, (p.low[2]! + p.high[2]!) / 2]
const nameOf = (p: Piece): string => `${p.who} ${p.name} ${p.line}`
interface Row { at: V3; bad: number; says: string }
function table(title: string, rows: readonly (readonly [Piece, Row])[]): void {
  const by = new Map<string, Row[]>()
  for (const [p, r] of rows) { const k = nameOf(p); if (!k.includes(only)) continue; const l = by.get(k); if (l) l.push(r); else by.set(k, [r]) }
  console.log(`\n${title}: ${[...by.values()].reduce((n, l) => n + l.length, 0)} in ${by.size} kinds`)
  for (const [k, l] of [...by].sort((a, b) => b[1].length - a[1].length)) {
    l.sort((a, b) => b.bad - a.bad)
    console.log(`${String(l.length).padStart(5)}  ${k}   ${l.slice(0, Number(many)).map((r) => `(${r.at.map((v) => v.toFixed(1)).join(', ')}) ${r.says}`).join(' | ')}`)
  }
}
if (what === 'floats' || what === 'all') table('In the air', pieces.flatMap((p) => {
  if (p.held || size(p) < SMALL) return []
  let gap = Infinity
  for (let i = 0; i < p.t.length; i += 3) { const [x, y, z] = [p.t[i]!, p.t[i + 1]!, p.t[i + 2]!], on = w.solid.under(x, y - 0.004, z)?.y ?? ground(x, z); if (y - on < gap) gap = y - on }
  return gap < SEEN ? [] : [[p, { at: middle(p), bad: gap, says: `gap ${gap.toFixed(2)}, ${beside(p)} from what is beside it, ${size(p).toFixed(2)} across` }] as const]
}))
/** How much of its height is in the ground, and its foot there in eight directions, of all its width. */
function foot(p: Piece): { deep: number; foot: number; least: number } | null {
  const [x, , z] = middle(p), g = ground(x, z), high = p.high[1]! - p.low[1]!, all = new Float32Array(8), under = new Float32Array(8)
  if (!(g === g) || g < p.low[1]! - 0.02) return null
  // Its corners, and points of its faces between them: a pebble has few.
  for (let i = 0; i < p.t.length; i += 9) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.33, 0.33]] as const) {
    const [px, py, pz] = [0, 1, 2].map((q) => p.t[i + q]! * (1 - a - b) + p.t[i + 3 + q]! * a + p.t[i + 6 + q]! * b) as [number, number, number], dx = px - x, dz = pz - z, k = Math.min(7, Math.floor(((Math.atan2(dz, dx) / Math.PI + 1) / 2) * 8)), r = Math.hypot(dx, dz)
    if (r > all[k]!) all[k] = r
    if (r > under[k]! && py < ground(px, pz) + 0.01) under[k] = r
  }
  const shares = [...all].map((r, i) => (r ? under[i]! / r : 1))
  return { deep: (g - p.low[1]!) / high, foot: shares.reduce((a, b) => a + b) / 8, least: Math.min(...shares) }
}
if (what === 'deep' || what === 'all') {
  // Only what lies there as one thing and is no blade: as high as it is wide, more or less.
  const rows = pieces.flatMap((p) => {
    const high = p.high[1]! - p.low[1]!, wide = Math.min(p.high[0]! - p.low[0]!, p.high[2]! - p.low[2]!)
    if (!p.heavy || high < 0.1 || wide < 0.1 || high > 30 || wide > 14) return []
    const f = foot(p)
    return f && (f.deep < 0.2 || f.least < 0.35) ? [[p, { at: middle(p), bad: 1 - f.foot, says: `${Math.round(f.deep * 100)} % in, foot ${f.foot.toFixed(2)}, least ${f.least.toFixed(2)}, ${size(p).toFixed(2)} across` }] as const] : []
  })
  table('Hardly in the ground', rows)
}
if (what === 'through' || what === 'all') {
  // Every board one walks on: its upper triangles, by squares of a metre.
  const tops = new Map<number, number[]>(), from: [Piece, number][] = []
  const key = (x: number, z: number): number => (Math.floor(x) + 512) * 1024 + Math.floor(z) + 512
  for (const p of pieces) if (p.floor) for (let i = 0; i < p.t.length; i += 9) {
    const t = p.t, ux = t[i + 3]! - t[i]!, uy = t[i + 4]! - t[i + 1]!, uz = t[i + 5]! - t[i + 2]!, vx = t[i + 6]! - t[i]!, vy = t[i + 7]! - t[i + 1]!, vz = t[i + 8]! - t[i + 2]!, ny = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx)
    if (l < 0.02 || Math.abs(ny) / l < 0.8) continue
    from.push([p, i])
    for (let x = Math.floor(Math.min(t[i]!, t[i + 3]!, t[i + 6]!)); x <= Math.max(t[i]!, t[i + 3]!, t[i + 6]!); x++) for (let z = Math.floor(Math.min(t[i + 2]!, t[i + 5]!, t[i + 8]!)); z <= Math.max(t[i + 2]!, t[i + 5]!, t[i + 8]!); z++) { const k = key(x, z), m = tops.get(k); if (m) m.push(from.length - 1); else tops.set(k, [from.length - 1]) }
  }
  /** The floors over a point, each with its piece. */
  const over = (x: number, z: number): (readonly [number, Piece])[] => (tops.get(key(x, z)) ?? []).flatMap((n) => {
    const [p, i] = from[n]!, t = p.t, ax = t[i]!, az = t[i + 2]!, ux = t[i + 3]! - ax, uz = t[i + 5]! - az, vx = t[i + 6]! - ax, vz = t[i + 8]! - az, d = ux * vz - uz * vx, a = ((x - ax) * vz - (z - az) * vx) / d, b = (ux * (z - az) - uz * (x - ax)) / d
    return a >= 0 && b >= 0 && a + b <= 1 ? [[t[i + 1]! + (t[i + 4]! - t[i + 1]!) * a + (t[i + 7]! - t[i + 1]!) * b, p] as const] : []
    // Of each its upper side.
  }).filter(([y, p], _i, all) => all.every(([h, q]) => q !== p || h <= y))
  table('Sown, and comes up through a floor', pieces.flatMap((p) => {
    if (p.floor || size(p) < 0.1 || !SOWN.test(p.name)) return []
    // So much of it is over the boards, and some of it under them.
    let [out, where, at] = [0, '', middle(p)]
    for (let i = 0; i < p.t.length; i += 3) for (const [y, f] of over(p.t[i]!, p.t[i + 2]!)) { const h = p.t[i + 1]! - y; if (h > 0.02 && p.low[1]! < y - 0.02 && p.high[1]! - y > out && h > out) { out = h; where = f.line; at = [p.t[i]!, y, p.t[i + 2]!] } }
    return out ? [[p, { at, bad: out, says: `${out.toFixed(2)} over ${where}` }] as const] : []
  }))
  const land: (readonly [Piece, Row])[] = []
  for (const [p, i] of from) { const t = p.t, x = (t[i]! + t[i + 3]! + t[i + 6]!) / 3, z = (t[i + 2]! + t[i + 5]! + t[i + 8]!) / 3, y = (t[i + 1]! + t[i + 4]! + t[i + 7]!) / 3, g = ground(x, z); if (g > y + 0.02 && g < y + 2 && over(x, z).every(([h]) => h < g)) land.push([p, { at: [x, y, z], bad: g - y, says: `${(g - y).toFixed(2)} under the ground` }]) }
  table('Boards under the land', land)
  const plants = new Map<string, V3[]>()
  for (let i = -24; i < 24; i++) for (let j = -24; j < 24; j++) yardAt(w, i, j).forEach((list, n) => { for (let q = 0; q < list.length; q += 4) { const [x, z] = [list[q]!, list[q + 1]!], g = ground(x, z); for (const [y, f] of over(x, z)) if (y > g && y < g + 1.5) { const k = `${PLANTS[n]!.id} through ${f.who} ${f.line}`, l = plants.get(k); if (l) l.push([x, y, z]); else plants.set(k, [[x, y, z]]) } } })
  console.log('\nGrows through a floor:')
  for (const [k, l] of [...plants].sort((a, b) => b[1].length - a[1].length)) if (k.includes(only)) console.log(`${String(l.length).padStart(5)}  ${k}   ${l.slice(0, Number(many)).map((v) => `(${v.map((n) => n.toFixed(1)).join(', ')})`).join(' ')}`)
}
