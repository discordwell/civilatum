import { hash } from '../../../land/noise'
import { SPRAY } from '../../flora/leaves'
import { add, along, axis, BELL, bitAt, clamp, FOOT, FORK, GIVES, GREAT, LIMBS, longOf, LOW, OVER, offSwing, sub, unit, type Limb, type V3 } from './plan'

// How the tree grows: from its limbs towards the light. Wherever leaves are to be hangs a point; every branch grows a step towards the points that are nearest to it, and a point that has been reached is gone. That makes the forks of a real
// tree, and it fills the crown as somebody has composed it: in clouds of leaves with sky between them, bare and dark inside. Worked out once, while the page loads.

/** Metres of a step, how far a branch sees, and how near is there. */
const STEP = 1.35, SEES = 11, THERE = 1.75
/** The thinnest twig. Where two meet the one below is as thick as both. */
const TWIG = 0.05, PIPE = 2.35
/** What is thicker stands still and is wood to stand on; what is thinner moves with the leaves. */
export const STIFF = 0.24

/** The crown: its middle, and half as wide, as high above it and as deep below as it is. */
const CROWN = { at: [-189, 88, -31] as V3, wide: 42, up: 37, down: 25 }

export interface Node { at: V3; from: number; r: number; /** Metres from the nearest thick wood. */ limp: number; /** How far it goes along with the twig that gives, 0 to 1. */ gives: number; /** Of those above it the one that goes on as this one. */ next: number }
export interface Grown {
  nodes: readonly Node[]
  /** Branches as lines of nodes, the first the one it grows out of. */
  chains: readonly (readonly number[])[]
  /** SPRAY numbers for each handful of leaves. */
  sprays: Float32Array
  apples: readonly V3[]
}

let kept: Grown | null = null
export function grownNow(): Grown {
  const work = grow()
  for (;;) { const step = work.next(); if (step.done) return step.value }
}

/** Where leaves want to be. */
function* clouds(roll: () => number): Generator<void, V3[]> {
  const out: V3[] = [], mids: V3[] = [], { at: [cx, cy, cz], wide, up, down } = CROWN
  // The clouds: on the outside of the crown, none too near to another.
  for (let i = 0; i < 4000 && mids.length < 104; i++) {
    const a = roll() * Math.PI * 2, s = roll() * 2 - 1, q = Math.sqrt(1 - s * s), k = 0.74 + 0.22 * roll()
    const r = wide * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5))
    const p: V3 = [cx + Math.cos(a) * q * r * k, cy + (s > 0 ? up : down) * s * k, cz + Math.sin(a) * q * r * k]
    // Below its middle it is hollow: only its edge hangs down.
    if (s < -0.12 && q < 0.8) continue
    if (offSwing(p) < 2 || mids.some((m) => Math.hypot(m[0] - p[0], (m[1] - p[1]) * 1.25, m[2] - p[2]) < 8.2)) continue
    mids.push(p)
  }
  // And one round the end of each limb that reaches farther than the crown.
  for (const l of LIMBS) mids.push(add(l.at.at(-1)!, l === BELL ? [-1.5, 1.5, -1] : [0, 0.5, 0]), ...(l === LOW ? [20, 12, 5].map((d) => add(bitAt(l, longOf(l) - d).at, [0, 2.5, d % 2 ? 2 : -2])) : []))
  yield
  for (const m of mids) {
    if (mids.indexOf(m) % 8 === 7) yield
    const r = 4.8 + 3.2 * roll(), n = Math.round(r * r * 1.15)
    for (let i = 0; i < n; i++) {
      const a = roll() * Math.PI * 2, s = roll() * 2 - 1, q = Math.sqrt(1 - s * s), k = r * roll() ** 0.45
      const p: V3 = [m[0] + Math.cos(a) * q * k * 1.15, m[1] + s * k * 0.62, m[2] + Math.sin(a) * q * k * 1.15]
      if (free(p) > 0.4) out.push(p)
    }
  }
  return out
}

/** Metres to where nothing may grow, below 0 in it: where the swing flies, over the limb he rides on, and round the trunk where his road is. */
function free(p: V3): number {
  let off = offSwing(p)
  if (p[0] > -195 && p[0] < -149 && p[1] > 60 && p[1] < 86) for (const { at, r } of along(BELL)) {
    const up = p[1] - at[1]
    if (up < -0.6 || up > 5.6 + r) continue
    off = Math.min(off, Math.hypot(p[0] - at[0], p[2] - at[2]) - 1.9)
  }
  const h = p[1] - FOOT[1]
  if (h < FORK + 4) { const o = axis(h); off = Math.min(off, Math.hypot(p[0] - o[0], p[2] - o[2]) - 9.5) }
  return off
}

export function* grow(): Generator<void, Grown> {
  if (kept) return kept
  let nth = 0
  const roll = (): number => hash(nth++, 77, 5)
  const nodes: Node[] = [], kids: number[] = []
  const put = (at: V3, from: number): number => { nodes.push({ at, from, r: 0, limp: 0, gives: 0, next: -1 }); kids.push(0); if (from >= 0) kids[from]!++; return nodes.length - 1 }
  /** Of the limbs how thick they are is known. */
  const thick = new Map<number, number>(), end = longOf(BELL)
  const first = (l: Limb): void => {
    let last = -1, d = 2
    for (const b of along(l)) if (b.d >= d) {
      last = put(b.at, last)
      thick.set(last, b.r)
      if (l === BELL) nodes[last]!.gives = clamp((b.d - end + GIVES) / GIVES)
      // The bough with the bell goes along with it, a third as far.
      if (l === OVER) nodes[last]!.gives = 0.58 * clamp(b.d / longOf(l)) ** 1.2
      d += STEP
    }
  }
  LIMBS.forEach(first)
  const wants = yield* clouds(roll)
  yield
  /** For each point the branch that is nearest to it, and how far that is, squared. In plain numbers: it is asked twenty million times. */
  let many = wants.length
  const px = Float64Array.from(wants, (p) => p[0]), py = Float64Array.from(wants, (p) => p[1]), pz = Float64Array.from(wants, (p) => p[2]), who = new Int32Array(many).fill(-1), away = new Float64Array(many).fill(Infinity)
  const look = function* (from: number): Generator<void> {
    const n = nodes.length - from, x = new Float64Array(n), y = new Float64Array(n), z = new Float64Array(n)
    for (let k = 0; k < n; k++) [x[k], y[k], z[k]] = nodes[from + k]!.at
    for (let i = 0; i < many; i++) {
      let best = who[i]!, d = away[i]!
      const a = px[i]!, b = py[i]!, c = pz[i]!
      for (let k = 0; k < n; k++) {
        const u = a - x[k]!, v = b - y[k]!, w = c - z[k]!, e = u * u + v * v + w * w
        if (e < d) { d = e; best = from + k }
      }
      who[i] = best
      away[i] = d
      if (i % 400 === 399) yield
    }
  }
  yield* look(0)
  for (let round = 0; round < 60 && many; round++) {
    const pull = new Map<number, [number, number, number, number]>()
    for (let i = 0; i < many; i++) {
      const far = Math.sqrt(away[i]!), one = who[i]!
      if (far > SEES + round * 0.7) continue
      const { at } = nodes[one]!, p = pull.get(one) ?? [0, 0, 0, 0]
      p[0] += (px[i]! - at[0]) / far; p[1] += (py[i]! - at[1]) / far; p[2] += (pz[i]! - at[2]) / far; p[3]++
      pull.set(one, p)
    }
    yield
    const from = nodes.length
    let done = 0
    for (const [one, [x, y, z, n]] of pull) {
      if (++done % 120 === 0) yield
      const { at, from: was } = nodes[one]!, went = was >= 0 ? unit(sub(at, nodes[was]!.at)) : ([0, 1, 0] as V3)
      // Towards them, a little the way it came, never quite straight, and what is thin hangs.
      const go = unit([x / n + went[0] * 0.45 + (roll() - 0.5) * 0.5, y / n + went[1] * 0.35 + (roll() - 0.5) * 0.5 + 0.02, z / n + went[2] * 0.45 + (roll() - 0.5) * 0.5])
      const to = add(at, go, STEP * (0.8 + 0.4 * roll()))
      if (kids[one]! > 3 || free(to) < 0) continue
      const k = put(to, one)
      nodes[k]!.gives = nodes[one]!.gives
    }
    if (nodes.length === from) break
    yield* look(from)
    // What has been reached is gone; the last one takes its place.
    for (let i = many - 1; i >= 0; i--) if (away[i]! <= THERE * THERE) { many--; px[i] = px[many]!; py[i] = py[many]!; pz[i] = pz[many]!; who[i] = who[many]!; away[i] = away[many]! }
    yield
  }

  // How thick each is, from the tips down; and which of its branches goes on as it.
  const sum = new Float64Array(nodes.length), best = new Float64Array(nodes.length)
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]!, r = Math.max(TWIG, sum[i]! ** (1 / PIPE))
    n.r = Math.max(thick.get(i) ?? 0, Math.min(r, 0.9))
    if (n.from < 0) continue
    sum[n.from]! += r ** PIPE
    const much = thick.has(i) ? 10 + n.r : n.r
    if (much > best[n.from]!) { best[n.from] = much; nodes[n.from]!.next = i }
  }
  for (const [i, n] of nodes.entries()) if (n.from >= 0) {
    const p = nodes[n.from]!
    if (!thick.has(i)) n.r = Math.min(n.r, p.r * 0.92)
    n.limp = n.r > STIFF ? 0 : p.limp + Math.hypot(...sub(n.at, p.at))
  }
  yield
  const chains: number[][] = []
  nodes.forEach((n, i) => {
    if (n.from >= 0 && nodes[n.from]!.next === i) return
    const c = n.from >= 0 ? [n.from, i] : [i]
    for (let k = n.next; k >= 0; k = nodes[k]!.next) c.push(k)
    if (c.length > 1) chains.push(c)
  })
  yield

  const at: number[] = []
  for (const [i, n] of nodes.entries()) {
    if (n.r > 0.13 || n.from < 0) continue
    const p = nodes[n.from]!, go = unit(sub(n.at, p.at)), tip = n.next < 0, many = tip ? 3 : roll() < 0.42 ? 2 : 1
    for (let k = 0; k < many; k++) {
      const u = tip && !k ? 1 : roll(), out = unit([roll() - 0.5, roll() * 0.75 - 0.2, roll() - 0.5])
      const o: V3 = [p.at[0] + (n.at[0] - p.at[0]) * u, p.at[1] + (n.at[1] - p.at[1]) * u, p.at[2] + (n.at[2] - p.at[2]) * u]
      const way = unit(add(go, out, tip && !k ? 0.25 : 1.3))
      if (free(add(o, way, 1)) < 0.2) continue
      at.push(...o, p.limp + (n.limp - p.limp) * u, ...way, 0.84 + 0.34 * roll(), n.gives, 1, hash(i, k, 9))
    }
    if (i % 150 === 0) yield
  }
  const sprays = Float32Array.from(at)
  yield* open(sprays)
  kept = { nodes, chains, sprays, apples: yield* apples(nodes, roll) }
  return kept
}

/** How much of the sky each has over it, through all the others: counted in cubes of three metres. */
function* open(s: Float32Array): Generator<void> {
  const CUBE = 3, cubes = new Map<number, number>(), key = (x: number, y: number, z: number): number => (Math.floor(x / CUBE) + 512) * 1048576 + (Math.floor(y / CUBE) + 512) * 1024 + Math.floor(z / CUBE) + 512
  for (let i = 0; i < s.length; i += SPRAY) { const k = key(s[i]!, s[i + 1]!, s[i + 2]!); cubes.set(k, (cubes.get(k) ?? 0) + 1) }
  const ways: V3[] = []
  for (let k = 0; k < 9; k++) { const a = k * 2.4, y = 0.25 + 0.75 * ((k + 0.5) / 9), q = Math.sqrt(1 - y * y); ways.push([Math.cos(a) * q, y, Math.sin(a) * q]) }
  yield
  for (let i = 0; i < s.length; i += SPRAY) {
    let sum = 0
    for (const w of ways) {
      let deep = 0
      for (let d = 2.5; d < 26; d += CUBE) deep += cubes.get(key(s[i]! + w[0] * d, s[i + 1]! + w[1] * d, s[i + 2]! + w[2] * d)) ?? 0
      sum += Math.exp(-deep * 0.24)
    }
    s[i + 9] = sum / ways.length
    if (i % (SPRAY * 150) === 0) yield
  }
}

/** Under which twigs apples hang: where one sees them, never two in one place, and beside the way to the bell. */
function* apples(nodes: readonly Node[], roll: () => number): Generator<void, V3[]> {
  const out: V3[] = [], way = along(BELL).filter((b) => b.d > 12), side = along(GREAT)
  for (const [i, n] of nodes.entries()) {
    if (i % 700 === 699) yield
    if (out.length >= 110) break
    if (n.r > 0.1 || n.next >= 0) continue
    const low = n.at[1] < 90, by = Math.min(...way.map((b) => Math.hypot(...sub(b.at, n.at)))), beside = by < 8 || side.some((b) => Math.hypot(...sub(b.at, n.at)) < 5)
    if (roll() > (beside ? 0.7 : low ? 0.3 : 0.1)) continue
    const at = add(n.at, [0, -1.2, 0])
    if (free(at) < 0.9 || out.some((o) => Math.hypot(...sub(o, at)) < 2.4)) continue
    out.push(at)
  }
  return out
}
