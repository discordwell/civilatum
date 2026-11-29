// The map of Civilatum, generated from a fixed seed for a given canvas size. Pure and deterministic.
// The composition lives in view-normalised coordinates, so every size shows the same continent: ocean to the
// west, the player's heartland in the middle, a mountain ridge with one pass to the east, rivals beyond it.
// The world is about 1.6x the view in each direction; the minimap shows all of it.
import { EMPIRES } from './copy'
import { SQRT3, hexDistance, neighborCR } from './hex'
import { hudBands, minimapRect, overlaps } from './layout'
import type { Rect } from './layout'

export const SEED = 1440

export const TERRAIN = { deep: 0, coast: 1, plains: 2, forest: 3, hills: 4, mountains: 5, desert: 6 } as const
export type Terrain = (typeof TERRAIN)[keyof typeof TERRAIN]

export interface City {
  hex: number
  empire: number
  index: number // founding order within its empire, capital = 0
  name: string
}

export interface World {
  w: number
  h: number
  R: number // hex radius in CSS px
  cols: number
  rows: number
  x0: number // centre of hex (0, 0)
  y0: number
  cx: Float32Array // centre of each hex
  cy: Float32Array
  nb: Int32Array // 6 neighbours per hex, -1 off the map
  terrain: Uint8Array
  inView: Uint8Array // the hex touches the visible rectangle
  rivers: number[][] // hex paths from source to the sea
  /** cities[e] is empire e's cities in founding order; e = 0 is the player. */
  cities: City[][]
  capital: number
  distCap: Float32Array // distance from the player's capital, jittered so the fog edge is ragged, in fog units
  todo: number // the hex with the missing texture
  paths: {
    patrol: number[] // the warrior's beat near the capital
    wet: number[] // the same warrior before the bug fix: straight into the sea
    scout: number[]
    settlers: number[][] // settlers[k]: capital to player city k (k >= 1)
    worker: number[]
    rival: number[][] // one unit per rival empire
  }
  routes: { path: number[]; rival: number }[] // trade routes from a player city to a rival's capital
  battle: [number, number] | null // adjacent hexes on the frontier with the first rival
}

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)

function hash2(x: number, y: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

/** A stable pseudo-random number in [0, 1) for any integer key: handy for per-hex and per-particle variety. */
export function hash1(n: number, salt = 0): number {
  return hash2(n, salt, SEED)
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash2(xi, yi, seed)
  const b = hash2(xi + 1, yi, seed)
  const c = hash2(xi, yi + 1, seed)
  const d = hash2(xi + 1, yi + 1, seed)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

function fbm(x: number, y: number, seed: number): number {
  let sum = 0
  let amp = 0.5
  let norm = 0
  for (let o = 0; o < 4; o++) {
    sum += amp * valueNoise(x, y, seed + o * 101)
    norm += amp
    amp *= 0.5
    x *= 2.03
    y *= 2.03
  }
  return sum / norm
}

/** Width over height of the whole world, for the minimap. */
export function aspectOf(cols: number, rows: number): number {
  return (cols * 1.5) / ((rows + 0.5) * SQRT3)
}

export const isWater = (t: number): boolean => t === TERRAIN.deep || t === TERRAIN.coast
const isWalkable = (t: number): boolean => !isWater(t) && t !== TERRAIN.mountains

/** Hex radius for a canvas size: about 24 hexes across a 480 px preview, capped so big canvases stay rich. */
export function hexRadius(w: number, h: number): number {
  return clamp(Math.min(w / 24, h / 11.5), 9, 34)
}

export function buildWorld(w: number, h: number, seed = SEED): World {
  const R = hexRadius(w, h)
  const HH = SQRT3 * R
  const viewCols = Math.ceil(w / (1.5 * R)) + 1
  const viewRows = Math.ceil(h / HH) + 1
  const mx = Math.ceil(viewCols * 0.3) + 1
  const my = Math.ceil(viewRows * 0.3) + 1
  const cols = viewCols + 2 * mx
  const rows = viewRows + 2 * my
  const n = cols * rows
  const x0 = w / 2 - (1.5 * R * (cols - 1)) / 2
  const y0 = h / 2 - (HH * (rows - 1)) / 2 - HH / 4

  const cx = new Float32Array(n)
  const cy = new Float32Array(n)
  const nb = new Int32Array(n * 6)
  const inView = new Uint8Array(n)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c
      cx[i] = x0 + c * 1.5 * R
      cy[i] = y0 + r * HH + (c & 1 ? HH / 2 : 0)
      inView[i] = cx[i]! > -R && cx[i]! < w + R && cy[i]! > -HH / 2 && cy[i]! < h + HH / 2 ? 1 : 0
      for (let k = 0; k < 6; k++) {
        const [nc, nr] = neighborCR(c, r, k)
        nb[i * 6 + k] = nc >= 0 && nc < cols && nr >= 0 && nr < rows ? nr * cols + nc : -1
      }
    }
  }
  const colOf = (i: number): number => i % cols
  const rowOf = (i: number): number => Math.floor(i / cols)
  const dist = (a: number, b: number): number => hexDistance(colOf(a), rowOf(a), colOf(b), rowOf(b))

  // ---------- terrain ----------
  // Composition in view-normalised coordinates (nx, ny); detail noise in hex units, so a bigger canvas shows
  // more of it instead of the same blobs blown up.
  const terrain = new Uint8Array(n)
  const elev = new Float32Array(n)
  const valley = new Float32Array(n) // rivers prefer the low ground of this field, so they meander
  const aspect = w / h
  for (let i = 0; i < n; i++) {
    const nx = cx[i]! / w
    const ny = cy[i]! / h
    const hx = cx[i]! / (R * 6.5)
    const hy = cy[i]! / (R * 6.5)
    // the west coast, and the continent's far shores that only the minimap sees
    const west = (nx - 0.16) * 2.6
    const ox = (nx - 0.7) / 0.64
    const oy = (ny - 0.5) / 0.8
    let land = Math.min(west, (1 - (ox * ox + oy * oy)) * 1.3)
    land += (fbm(nx * aspect * 1.8, ny * 1.8, seed) - 0.5) * 0.95
    // a southern gulf, so the heartland has coast on two sides
    land -= 0.9 * Math.exp(-(((nx - 0.4) / 0.11) ** 2 + ((ny - 1.02) / 0.15) ** 2))
    // the ridge between the player and the rivals, with one pass in the middle
    const ridgeX = 0.645 + 0.06 * (ny - 0.5) + (fbm(ny * 4.2, 7.7, seed + 3) - 0.5) * 0.3
    const d = (nx - ridgeX) * aspect
    const pass = 1 - 0.95 * Math.exp(-(((ny - 0.52) / 0.08) ** 2))
    const ridge = Math.exp(-((d / 0.07) ** 2)) * pass
    const rough = fbm(hx + 40, hy + 40, seed + 1)
    const moist = fbm(hx * 0.9 + 90, hy * 0.9 - 20, seed + 2) + (0.5 - ny) * 0.12
    elev[i] = rough * 0.6 + ridge
    valley[i] = fbm(hx * 2.2 + 7, hy * 2.2 + 3, seed + 4)
    if (land <= 0) terrain[i] = TERRAIN.deep
    else if (ridge > 0.6 || (ridge > 0.3 && rough > 0.58)) terrain[i] = TERRAIN.mountains
    else if (ridge > 0.28 || rough > 0.64) terrain[i] = TERRAIN.hills
    else if (moist > 0.61) terrain[i] = TERRAIN.forest
    else if (moist < 0.4) terrain[i] = TERRAIN.desert
    else terrain[i] = TERRAIN.plains
  }
  for (let i = 0; i < n; i++) {
    if (terrain[i] !== TERRAIN.deep) continue
    for (let k = 0; k < 6; k++) {
      const j = nb[i * 6 + k]!
      if (j >= 0 && !isWater(terrain[j]!)) {
        terrain[i] = TERRAIN.coast
        break
      }
    }
  }

  const seen = (j: number): boolean => inView[j] === 1
  const insideView = (i: number, mxk = 1.1, myk = 0.75): boolean =>
    cx[i]! > R * mxk && cx[i]! < w - R * mxk && cy[i]! > HH * myk && cy[i]! < h - HH * myk

  // ---------- rivers: from the high ground down to the western sea, along the cheapest meandering path ----------
  const rivers: number[][] = []
  const riverHex = new Uint8Array(n)
  const sources = Array.from({ length: n }, (_, i) => i)
    .filter((i) => (terrain[i] === TERRAIN.hills || terrain[i] === TERRAIN.mountains) && insideView(i, 2, 1))
    .filter((i) => cx[i]! / w > 0.48 && cx[i]! / w < 0.7)
    .sort((a, b) => elev[b]! - elev[a]! || a - b)
  const wantRivers = clamp(Math.round((viewCols * viewRows) / 120), 2, 3)
  for (const s of sources) {
    if (rivers.length >= wantRivers) break
    if (rivers.some((rv) => rv.some((j) => dist(j, s) < 4))) continue
    const path = cheapest(n, nb, s, (j) => isWater(terrain[j]!) && seen(j) && cx[j]! / w < 0.6, (a, b) => {
      if (riverHex[b]) return 50
      const t = terrain[b]!
      return 1 + 6 * Math.max(0, elev[b]! - elev[a]!) + (t === TERRAIN.mountains ? 4 : 0) + (cx[b]! > cx[a]! ? 0.8 : 0) + valley[b]! * 9 + (seen(b) ? 0 : 6)
    })
    if (!path || path.length < 4) continue
    rivers.push(path)
    for (const j of path) if (!isWater(terrain[j]!)) riverHex[j] = 1
  }

  // ---------- cities ----------
  const nearRiver = (i: number): boolean => riverHex[i] === 1 || ring(nb, i).some((j) => riverHex[j] === 1)
  const nearSea = (i: number): boolean => ring(nb, i).some((j) => isWater(terrain[j]!))
  const siteScore = (i: number): number => {
    const t = terrain[i]!
    if (!isWalkable(t)) return -Infinity
    return 1 + (nearRiver(i) ? 2 : 0) + (nearSea(i) ? 1.4 : 0) + (t === TERRAIN.plains ? 0.6 : 0) - (t === TERRAIN.desert ? 0.8 : 0) - (t === TERRAIN.hills ? 0.3 : 0) + hash2(i, 7, seed) * 0.6
  }
  const anchors: [number, number][] = [
    [0.34, 0.5],
    [0.84, 0.38],
    [0.85, 0.74],
  ]
  // a city and its name pill must stay clear of the game's HUD
  const bands = hudBands(w, h)
  const mini = minimapRect(w, h, aspectOf(cols, rows))
  const label = R * 0.56 + Math.max(8, R * 0.42) * 1.7
  const clearOfHud = (i: number): boolean => {
    const x = cx[i]!
    const y = cy[i]!
    if (y - R * 0.5 < bands.top || y + label > h - bands.bottom) return false
    return !overlaps({ x: x - R * 1.2, y: y - R * 0.6, w: R * 2.4, h: R * 0.6 + label }, mini)
  }
  const nearestHex = (nx: number, ny: number): number => {
    let best = 0
    let bd = Infinity
    for (let i = 0; i < n; i++) {
      const dd = (cx[i]! - nx * w) ** 2 + (cy[i]! - ny * h) ** 2
      if (dd < bd) {
        bd = dd
        best = i
      }
    }
    return best
  }
  const placed: number[] = []
  const taken: Rect[] = [] // tokens and name pills already on the map
  const fs = Math.max(8, R * 0.42)
  const footprint = (i: number, name: string): Rect[] => {
    const lw = name.length * fs * 0.6 + fs * 2.8
    return [
      { x: cx[i]! - R * 0.5, y: cy[i]! - R * 0.5, w: R, h: R },
      { x: cx[i]! - lw / 2, y: cy[i]! + R * 0.56, w: lw, h: fs * 1.6 },
    ]
  }
  const free = (i: number, name: string): boolean =>
    placed.every((j) => dist(i, j) >= 3) && footprint(i, name).every((a) => taken.every((b) => !overlaps(a, b)))
  const cities: City[][] = EMPIRES.map(() => [])
  const found = (i: number, e: number, name: string): void => {
    placed.push(i)
    taken.push(...footprint(i, name))
    cities[e]!.push({ hex: i, empire: e, index: cities[e]!.length, name })
  }
  const pickSite = (around: number, maxD: number, distWeight: number, side: (i: number) => boolean, name: string): number => {
    let best = -1
    let bs = -Infinity
    for (let i = 0; i < n; i++) {
      if (!insideView(i) || !clearOfHud(i) || !side(i) || !free(i, name)) continue
      const d = dist(i, around)
      if (d > maxD) continue
      const sc = siteScore(i) - distWeight * d
      if (sc > bs) {
        bs = sc
        best = i
      }
    }
    return best
  }
  const playerSide = (i: number): boolean => cx[i]! / w < 0.58
  const rivalSide = (i: number): boolean => cx[i]! / w > 0.69
  const sides = [playerSide, rivalSide, rivalSide]
  // capitals first, so a sprawling player cannot squat on a rival's capital
  EMPIRES.forEach((emp, e) => {
    const anchor = nearestHex(anchors[e]![0], anchors[e]![1])
    const cap = pickSite(anchor, 4, 0.7, sides[e]!, emp.cities[0]!)
    if (cap >= 0) found(cap, e, emp.cities[0]!)
  })
  const want = [5, 3, 3]
  for (let round = 1; round < 5; round++) {
    EMPIRES.forEach((emp, e) => {
      const list = cities[e]!
      if (list.length === 0 || list.length >= want[e]! || round >= want[e]!) return
      const name = emp.cities[list.length] ?? `City ${list.length + 1}`
      const site = pickSite(list[0]!.hex, e === 0 ? 6 : 5, 0.18, sides[e]!, name)
      if (site >= 0) found(site, e, name)
    })
  }
  const capital = cities[0]![0]?.hex ?? nearestHex(anchors[0]![0], anchors[0]![1])

  // ---------- fog distance ----------
  // measured in home-laptop hexes, so the same share of the map is explored at every canvas size
  const fogScale = clamp(8.8 / viewRows, 0.45, 1.2)
  const distCap = new Float32Array(n)
  for (let i = 0; i < n; i++) distCap[i] = (dist(i, capital) + hash2(i, 31, seed) * 1.4) * fogScale

  // ---------- unit paths ----------
  const walk = (from: number, to: number): number[] => bfs(n, nb, from, (j) => j === to, (j) => isWalkable(terrain[j]!) && seen(j)) ?? [from]
  const pickNear = (dMin: number, dMax: number, salt: number, ok: (i: number) => boolean): number => {
    let best = capital
    let bs = -1
    for (let i = 0; i < n; i++) {
      if (!insideView(i) || !isWalkable(terrain[i]!) || !ok(i)) continue
      const d = dist(i, capital)
      if (d < dMin || d > dMax) continue
      const sc = hash2(i, salt, seed)
      if (sc > bs) {
        bs = sc
        best = i
      }
    }
    return best
  }
  const isCity = (i: number): boolean => placed.includes(i)
  // units start next to the capital, not on it, so they never hide a city
  const offCity = (path: number[]): number[] => {
    let a = 0
    let b = path.length
    if (b - a > 2 && isCity(path[a]!)) a++
    if (b - a > 2 && isCity(path[b - 1]!)) b--
    return path.slice(a, b)
  }
  const patrol = offCity(walk(capital, pickNear(3, 3, 11, (i) => !isCity(i) && playerSide(i))))
  const wet = (() => {
    const found = bfs(n, nb, capital, (j) => isWater(terrain[j]!), (j) => isWalkable(terrain[j]!) && seen(j))
    if (!found) return patrol
    const toSea = offCity(found)
    const last = toSea[toSea.length - 1]!
    const further = ring(nb, last).find((j) => isWater(terrain[j]!) && !toSea.includes(j) && seen(j))
    return further !== undefined ? [...toSea, further] : toSea
  })()
  const scout = offCity(walk(capital, pickNear(5, 7, 13, (i) => !isCity(i) && playerSide(i))))
  // a settler walks onto its own site, which is not a city yet when it gets there
  const settlers = cities[0]!.map((c) => (c.index === 0 ? [] : walk(capital, c.hex).slice(1)))
  const worker = cities[0]![1] && cities[0]![2] ? offCity(walk(cities[0]![1].hex, cities[0]![2].hex)) : patrol

  // ---------- rivals: trade, war ----------
  const routes: { path: number[]; rival: number }[] = []
  const front = cities[1]![0] ? walk(capital, cities[1]![0].hex) : []
  const battle: [number, number] | null = front.length >= 4 ? [front[Math.floor(front.length / 2) - 1]!, front[Math.floor(front.length / 2)]!] : null
  if (front.length >= 2) routes.push({ path: front, rival: 1 })
  if (cities[2]![0] && cities[0]![1]) {
    const r2 = walk(cities[0]![1].hex, cities[2]![0].hex)
    if (r2.length >= 2) routes.push({ path: r2, rival: 2 })
  }
  const rival = [1, 2].map((e) => {
    const list = cities[e]!
    if (!list[0]) return []
    if (e === 1 && battle) return walk(list[0].hex, battle[1])
    return list[1] ? walk(list[0].hex, list[1].hex) : []
  })

  // ---------- the missing texture ----------
  const busy = new Set<number>([...placed, ...patrol, ...scout])
  let todo = pickNear(2, 3, 17, (i) => !busy.has(i) && terrain[i] !== TERRAIN.hills && ring(nb, i).every((j) => !isCity(j)))
  if (todo === capital) todo = pickNear(2, 4, 19, (i) => !isCity(i))

  return {
    w, h, R, cols, rows, x0, y0, cx, cy, nb, terrain, inView, rivers, cities, capital, distCap, todo,
    paths: { patrol, wet, scout, settlers, worker, rival },
    routes,
    battle,
  }
}

export function ring(nb: Int32Array, i: number): number[] {
  const out: number[] = []
  for (let k = 0; k < 6; k++) {
    const j = nb[i * 6 + k]!
    if (j >= 0) out.push(j)
  }
  return out
}

/** Shortest path by steps, neighbours in a fixed order so the result is stable. */
function bfs(n: number, nb: Int32Array, from: number, goal: (j: number) => boolean, pass: (j: number) => boolean): number[] | null {
  const prev = new Int32Array(n).fill(-2)
  prev[from] = -1
  const queue = [from]
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!
    if (i !== from && goal(i)) return trace(prev, i)
    for (let k = 0; k < 6; k++) {
      const j = nb[i * 6 + k]!
      if (j < 0 || prev[j] !== -2) continue
      if (!pass(j) && !goal(j)) continue
      prev[j] = i
      queue.push(j)
    }
  }
  return null
}

/** Dijkstra over every hex to the first goal; n is small, so a linear scan for the next node is fine. */
function cheapest(n: number, nb: Int32Array, from: number, goal: (j: number) => boolean, cost: (a: number, b: number) => number): number[] | null {
  const d = new Float64Array(n).fill(Infinity)
  const prev = new Int32Array(n).fill(-1)
  const done = new Uint8Array(n)
  d[from] = 0
  for (;;) {
    let i = -1
    let best = Infinity
    for (let j = 0; j < n; j++) if (!done[j] && d[j]! < best) { best = d[j]!; i = j }
    if (i < 0) return null
    if (i !== from && goal(i)) return trace(prev, i)
    done[i] = 1
    for (let k = 0; k < 6; k++) {
      const j = nb[i * 6 + k]!
      if (j < 0 || done[j]) continue
      const nd = best + cost(i, j)
      if (nd < d[j]!) { d[j] = nd; prev[j] = i }
    }
  }
}

function trace(prev: Int32Array, end: number): number[] {
  const out = [end]
  let i = end
  while (prev[i]! >= 0) {
    i = prev[i]!
    out.push(i)
  }
  return out.reverse()
}
