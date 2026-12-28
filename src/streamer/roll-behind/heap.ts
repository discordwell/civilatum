// The Heap itself: a mountain of blocks in layers, one for every game that was deleted, grey baseplates at the bottom
// and a green flag at the top, on a wide plain. It is built round the course: whatever height the way has at a place,
// the blocks fill the mountain up to it. Made once.
import { Sink, WORLD, add, atIn, ball, dice, hex, lerp, mix3, rod, shade, smooth, turned,
  within } from '../deadwatch/ending/mesh'
import type { Frame, RGB, V3 } from '../deadwatch/ending/mesh'
import { CATCHES, STRIPS } from './course'
import { CUT, GOAL, RIVER, STUNT, WAY, onWay } from './way'
import { boxCar, chunk, coneAt, crate, flag, stud, suitcase, tree, tyre, wagon } from './shapes'
import { MADE } from './stage'

const RAD = Math.PI / 180
const BINS = 720

/** A step of the mountain at one angle: from and to, out from the middle, and how high. */
interface Step {
  r0: number
  r1: number
  y: number
}

/** The way goes on past the flag, for another day. */
const UPPER_FROM = GOAL + 4
const upperWidth = (s: number): number => (s < UPPER_FROM + 3 ? 6 : 3.6)

const steps: Step[][] = (() => {
  const by: Map<string, Step>[] = Array.from({ length: BINS }, () => new Map())
  const put = (name: string, x: number, z: number, w: number, y: number): void => {
    const r = Math.hypot(x, z)
    const mid = Math.round((Math.atan2(x, z) / RAD + 360) * (BINS / 360))
    const spread = Math.ceil(((0.4 / r) * BINS) / (2 * Math.PI))
    for (let b = mid - spread; b <= mid + spread; b++) {
      const m = by[((b % BINS) + BINS) % BINS]!
      const known = m.get(name)
      if (known) {
        known.r0 = Math.min(known.r0, r - w / 2)
        known.r1 = Math.max(known.r1, r + w / 2)
        known.y = Math.min(known.y, y)
      } else m.set(name, { r0: r - w / 2, r1: r + w / 2, y })
    }
  }
  STRIPS.forEach((st) => {
    if (['tongue', 'wagon', 'kicker', 'bar'].includes(st.name)) return
    // Beside the parked car there is a drop, and it looks like one.
    const deep = st.name === 'plank' || st.name === 'car' ? 2.4 : 0
    for (let i = 0; i < st.n; i++) {
      if (st.s[i]! < 16) continue
      // Where the way bends right the Heap stands back, or the camera would be in it.
      const room = 4.6 * smooth((st.s[i]! - 16) / 3) * smooth((40 - st.s[i]!) / 8)
      const out = Math.hypot(st.x[i]!, st.z[i]!)
      const w = Math.min(st.w[i]! + room, 2 * (out - 21.5 - room / 2))
      put(`${st.id} ${Math.floor(i / 60)}`, st.x[i]! * (1 - room / 2 / out), st.z[i]! * (1 - room / 2 / out),
        Math.max(st.w[i]!, w) + deep, st.y[i]! - deep)
    }
  })
  for (const [name, gap, deep] of [['river', RIVER, 2.1], ['gap', STUNT, 5]] as const)
    for (let s = gap.from; s <= gap.to; s += 0.4) {
      const p = onWay(s)
      put(name, p.x, p.z, name === 'river' ? 6.4 : 5, p.y - deep)
    }
  for (let s = UPPER_FROM; s < (WAY.n - 1) * 0.5; s += 0.4) {
    const p = onWay(s)
    put(`up ${Math.floor((s - UPPER_FROM) / 30)}`, p.x, p.z, upperWidth(s), p.y)
  }
  return by.map((m) => [...m.values()].sort((a, b) => b.r0 - a.r0))
})()

const PEAK = 37.5

/** How high the mountain is here, before it is cut into blocks. */
export function heapAt(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const list = steps[((Math.round((Math.atan2(x, z) / RAD + 360) * (BINS / 360)) % BINS) + BINS) % BINS]!
  let inside = Infinity
  let outer: Step | null = null
  let inner: Step | null = null
  for (const s of list) {
    if (r >= s.r0 && r <= s.r1) inside = Math.min(inside, s.y)
    else if (s.r0 > r && (!outer || s.r0 < outer.r0)) outer = s
    else if (s.r1 < r && (!inner || s.r1 > inner.r1)) inner = s
  }
  if (inside < Infinity) return inside - 0.42
  if (!outer) {
    if (!inner) return PEAK - r
    // Down to the plain.
    return inner.y - (r - inner.r1) * 1.35 - 0.6
  }
  if (!inner) return lerp(outer.y, PEAK, smooth((outer.r0 - r) / Math.max(0.5, outer.r0)))
  const u = (outer.r0 - r) / Math.max(0.01, outer.r0 - inner.r1)
  return lerp(outer.y, inner.y - 0.4, Math.max(0, Math.min(1, u)) ** 0.85)
}

/** What each layer was. */
const LAYERS: readonly { to: number; tints: readonly RGB[]; made: number }[] = [
  { to: 2.6, tints: [0xb9c0c9, 0xa9b1bd, 0xc9ced4, 0x9aa4b2, 0x8fd16a].map(hex), made: MADE.gloss },
  { to: 6.2, tints: [0xc99b5f, 0xb98848, 0xd8b273, 0x9fb04f, 0x86a544].map(hex), made: MADE.dirt },
  { to: 10.6, tints: [0x6d7a8f, 0x5f6b80, 0x7f8ca0, 0x8794a6, 0xf08a35].map(hex), made: MADE.dirt },
  { to: 16.6, tints: [0x3f86d8, 0xf4efe4, 0xe5533f, 0x2f6fc0, 0xffc93a].map(hex), made: MADE.gloss },
  { to: 25, tints: [0xf0a39a, 0xf6e2b5, 0x74cbc2, 0xf7c0a8, 0xe9776f].map(hex), made: MADE.gloss },
  { to: 33, tints: [0x7d7fa8, 0x9497bd, 0x6a6b94, 0xa9abce, 0x5b5c82].map(hex), made: MADE.matte },
  { to: 99, tints: [0x7ddb6a, 0x5cc955, 0x98e682, 0x5cc955, 0x7ddb6a].map(hex), made: MADE.gloss },
]
const layerAt = (y: number, n: number): (typeof LAYERS)[number] => LAYERS.find((l) => y + (dice(n) - 0.5) * 1.6 < l.to)!

function blockTint(y: number, n: number): { c: RGB; made: number } {
  const l = layerAt(y, n)
  const pick = dice(n + 3)
  const c = l.tints[pick < 0.36 ? 0 : pick < 0.62 ? 1 : pick < 0.8 ? 2 : pick < 0.92 ? 3 : 4]!
  return { c: shade(c, 0.88 + 0.2 * dice(n + 5)), made: l.made }
}

/** Which list of triangles a thing at this place goes into. */
type Into = (x: number, z: number) => Sink

/** The mountain, as columns of blocks on rings; only what sticks out is made. */
function mountain(into: Into): void {
  const row = 1.45
  let n = 1
  for (let r = 0.8; r < 47; r += row) {
    const cells = Math.max(5, Math.round((2 * Math.PI * r) / 1.75))
    for (let c = 0; c < cells; c++) {
      n++
      const a = ((c + 0.5 * (Math.round(r / row) % 2)) / cells) * 2 * Math.PI
      const wide = (Math.PI * r) / cells
      let top = Infinity
      for (const dr of [-0.68, 0, 0.68]) for (const da of [-0.8, 0, 0.8]) {
        const q = a + (da * wide) / r
        top = Math.min(top, heapAt(Math.sin(q) * (r + dr), Math.cos(q) * (r + dr)))
      }
      if (top < 0.05) {
        if (r > 31) continue
        top = 0.1
      }
      const s = into(Math.sin(a) * r, Math.cos(a) * r)
      const mid = heapAt(Math.sin(a) * r, Math.cos(a) * r)
      // A slope is rougher than a step.
      const rough = Math.min(1, (mid - top) * 0.7)
      top += rough * (dice(n + 11) - 0.35) * 0.9
      // Down to the lowest of its neighbours, so that nobody sees in underneath.
      let low = top
      for (const [dr, da] of [[1.9, 0], [1.9, 1.2], [1.9, -1.2], [1.1, 0], [0.3, 2], [0.3, -2]] as const) {
        const q = a + (da * wide) / r
        low = Math.min(low, heapAt(Math.sin(q) * (r + dr * row), Math.cos(q) * (r + dr * row)))
      }
      let y = top
      let k = 0
      const floor = low - 0.9
      while (y > Math.max(floor, -0.6) && k < 16) {
        const h = Math.min(0.62 + 0.5 * dice(n + k * 17), y - Math.max(floor, -0.6) + 0.3)
        const { c: tint, made } = blockTint(y, n + k * 31)
        const out = (dice(n + k * 13) - 0.5) * 0.24 * (k ? 1 : rough)
        const f = turned([Math.sin(a) * (r + out), y - h, Math.cos(a) * (r + out)], a +
          (dice(n + k * 7) - 0.5) * 0.16 * (k ? 1 : rough))
        chunk(s, f, [wide * 1.02, h, row * 0.54], tint, made, ['-y', '-z'], 0.1)
        if (k === 0 && made === MADE.gloss && rough > 0.1 && dice(n + 23) > 0.6)
          for (const x of [-0.45, 0.45]) stud(s, { ...f, o: atIn(f, [x * wide, h, 0]) }, tint, 0.2, 0.1)
        y -= 2 * h
        k++
      }
    }
  }
}

/** A row of blocks right along the inside of the way, so that its wall starts where it says. */
function wallRow(into: Into): void {
  for (const st of STRIPS) {
    if (st.kind === 'plate') continue
    for (let i = 1; i < st.n; i += 3) {
      // Where the road swings out there is a kerb there and not the Heap.
      if (!st.left[i] || (st.s[i]! > CUT.from - 3 && st.s[i]! < CUT.to + 2)) continue
      const n = st.id * 400 + i
      const s = into(st.x[i]!, st.z[i]!)
      const f = turned([0, 0, 0], Math.atan2(-st.tz[i]!, st.tx[i]!) )
      const d = -st.w[i]! / 2 - 0.62
      let y = st.y[i]! - 0.5
      for (let k = 0; k < 4; k++) {
        const h = 0.42 + 0.34 * dice(n + k * 19)
        const in0 = 0.16 * k + (dice(n + k * 3) - 0.5) * 0.2
        const o: V3 = [st.x[i]! - st.tz[i]! * (d - in0), y + h, st.z[i]! + st.tx[i]! * (d - in0)]
        if (heapAt(o[0] * (1 - 0.6 / Math.hypot(o[0], o[2])), o[2] * (1 - 0.6 / Math.hypot(o[0], o[2]))) < y) break
        const { c, made } = blockTint(y, n + k * 5)
        chunk(s, { ...f, o }, [0.8, h, 0.62], c, made, ['-y'], 0.11)
        y += 2 * h
      }
    }
  }
}

/** What is stuck in it. */
function junk(into: Into): void {
  const bright = [0xe8483f, 0x2f9be0, 0xf6b21b, 0x43b86b, 0xef7fb0].map(hex)
  let placed = 0
  for (let i = 0; i < 1800 && placed < 190; i++) {
    const a = dice(i * 3.1) * 2 * Math.PI
    const r = 4 + 34 * Math.sqrt(dice(i * 5.7 + 1))
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]
    // Not on the way, nor hanging over it.
    const near = STRIPS.some((st) => {
      for (let k = 0; k < st.n; k += 2) if ((st.x[k]! - x) ** 2 + (st.z[k]! - z) ** 2 < (st.w[k]! / 2 +
        1) ** 2) return true
      return false
    })
    const y = heapAt(x, z)
    // Only where there is something to lie on.
    const steep = Math.max(...[0.9, -0.9].map((q) => Math.abs(heapAt(x * (1 + q / r), z * (1 + q / r)) - y))) > 1.5
    if (near || steep || y < 0.4 || CATCHES.some((c) => (c.thing.x - x) ** 2 + (c.thing.z - z) ** 2 < 3)) continue
    placed++
    const s = into(x, z)
    const f = turned([x, y + 0.25, z], dice(i + 0.5) * 6.28, (dice(i + 0.7) - 0.5) * 0.7, (dice(i + 0.9) - 0.5) * 0.7)
    const kind = dice(i * 1.7 + 2)
    const c = bright[Math.floor(dice(i + 4) * bright.length)]!
    if (kind < 0.2) coneAt(s, f, 1.5)
    else if (kind < 0.38) crate(s, f, 0.55 + 0.3 * dice(i))
    else if (kind < 0.52) tyre(s, f, 0.6)
    else if (kind < 0.68) suitcase(s, f, c, 1.5)
    else if (kind < 0.86) {
      chunk(s, f, [0.9, 0.36, 0.45], c, MADE.gloss, [], 0.05)
      for (const q of [-0.6, -0.2, 0.2, 0.6]) stud(s, { ...f, o: atIn(f, [q * 1.1, 0.36, 0]) }, c, 0.15, 0.1)
    } else {
      // A cartwheel.
      const w = turned([x, y + 0.7, z], dice(i) * 6, 1.2)
      tyre(s, w, 0.7)
    }
  }
}

/** The plain, its trees and the hills behind it. */
function plain(s: Sink, into: Into): void {
  const green = hex(0x86bf52)
  const pale = hex(0xb9cc62)
  const rows = [0, 20, 30, 40, 52, 66, 84, 110, 150, 210, 300]
  const segs = 72
  const y = (r: number, a: number): number => -0.06 + smooth((r - 70) / 160) * (3 +
    7 * Math.sin(a * 3 + 1) * Math.sin(a * 2 + r * 0.02))
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < segs; j++) {
      const c = (p: number, q: number): void => {
        const [r, a] = [rows[p]!, (q / segs) * 2 * Math.PI]
        const patch = 0.5 + 0.5 * Math.sin(a * 9 + r * 0.05) * Math.sin(r * 0.11 + a * 4)
        s.corner(Math.sin(a) * r, y(r, a), Math.cos(a) * r, 0, 1, 0, mix3(green, pale, patch), MADE.grass)
      }
      s.room(6)
      for (const [p, q] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]] as const) c(p, q)
    }
  const leaf = [0x4f9a45, 0x6bb04c, 0x3f8a4f, 0xe59a3c].map(hex)
  for (let i = 0; i < 230; i++) {
    const a = dice(i * 2.3) * 2 * Math.PI
    const r = 48 + 130 * dice(i * 4.1) ** 1.4
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]
    if (Math.abs(x + 7) < 9 && z > 0 && z < 70) continue
    tree(into(x, z), turned([x, y(r, a), z], 0), 1.3 + 1.8 * dice(i + 0.3), leaf[Math.floor(dice(i + 8) ** 1.6 * 4)]!)
  }
  leftovers(into)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 2 * Math.PI + dice(i) * 0.2
    const r = 235 + 45 * dice(i + 2)
    ball(s, { ...WORLD, o: [Math.sin(a) * r, -8, Math.cos(a) * r] }, [48 + 26 * dice(i + 5), 20 + 24 * dice(i + 6), 48],
      mix3(hex(0x78b562), hex(0x5d9f86), dice(i + 7)), MADE.grass, 18, 0, 0.55)
  }
}

/** Older versions, lying about on the plain: what there is to see from higher up. */
function leftovers(into: Into): void {
  const tints = [0xe8483f, 0x2f9be0, 0xf6b21b, 0x43b86b, 0xef7fb0].map(hex)
  const spot = (deg: number, r: number, up = 0.02, turn = 0): Frame => turned([Math.sin(deg * RAD) * r, up,
    Math.cos(deg * RAD) * r], turn)
  // Baseplates, each with a tower somebody never finished.
  ;([[32, 74], [74, 62], [118, 92], [196, 70], [238, 86], [300, 66], [331, 92]] as const).forEach(([deg, r], i) => {
    const f = spot(deg, r, 0.1, i)
    const s = into(f.o[0], f.o[2])
    const c = i % 3 ? hex(0xb8c0ca) : hex(0x57b96a)
    chunk(s, f, [7, 0.18, 7], c, MADE.gloss, ['-y'], 0.05)
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) chunk(s, { ...f, o: atIn(f, [x * 1.9, 0.26, z * 1.9]) },
      [0.45, 0.1, 0.45], c, MADE.gloss, ['-y'], 0.06)
    for (let k = 0; k < 9; k++) {
      const n = i * 20 + k
      chunk(s, { ...f, o: atIn(f, [Math.floor(dice(n) * 5 - 2) * 1.9, 1.2 + (k % 3) * 1.9,
        Math.floor(dice(n + 1) * 5 - 2) * 1.9]) }, [0.93, 0.93, 0.93], tints[Math.floor(dice(n + 2) * 5)]!,
        MADE.gloss, ['-y'], 0.12)
    }
  })
  // The cone rally's track, one lap.
  const ring = (deg: number, r: number, rx: number, rz: number): void => {
    const f = spot(deg, r, 0.06, deg)
    const s = into(f.o[0], f.o[2])
    const P = (a: number, w: number): V3 => atIn(f, [Math.cos(a) * (rx + w), 0,
      Math.sin(a) * (rz + w + 2 * Math.sin(a * 2))])
    for (let i = 0; i < 48; i++) {
      const [a, b] = [(i / 48) * 2 * Math.PI, ((i + 1) / 48) * 2 * Math.PI]
      s.quad(P(a, -2.4), P(b, -2.4), P(b, 2.4), P(a, 2.4), [0, 1, 0], hex(0x5a6374), MADE.road)
      for (const w of [-2.4, 2.4]) s.quad(add(P(a, w - 0.2), [0, 0.03, 0]), add(P(b, w - 0.2), [0, 0.03, 0]),
        add(P(b, w + 0.2), [0, 0.03, 0]), add(P(a, w + 0.2), [0, 0.03, 0]), [0, 1, 0],
        i % 2 ? hex(0xffffff) : hex(0xe8483f), MADE.road)
      if (i % 3 === 0) coneAt(s, turned(P(a, 3.4), i), 3)
    }
  }
  ring(97, 76, 19, 12)
  ring(262, 72, 15, 20)
  // Wagons in a circle, and a car park of boxes.
  const circle = spot(150, 78)
  const park = spot(215, 100)
  for (let i = 0; i < 7; i++) wagon(into(circle.o[0], circle.o[2]),
    within(circle, turned([Math.cos(i * 0.9) * 8, 0, Math.sin(i * 0.9) * 8], -i * 0.9, 0)))
  for (let i = 0; i < 15; i++) boxCar(into(park.o[0], park.o[2]), within(park,
    turned([(i % 5) * 4 - 8, 0, Math.floor(i / 5) * 7 - 7], 0.05 * Math.sin(i * 5))), tints[i % 5]!)
}

function clouds(s: Sink): void {
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI + dice(i + 1) * 0.3
    const r = 120 + 110 * dice(i + 2)
    const k = 7 + 9 * dice(i + 3)
    const o: V3 = [Math.sin(a) * r, 34 + 46 * dice(i + 4), Math.cos(a) * r]
    const side: V3 = [Math.cos(a), 0, -Math.sin(a)]
    for (let j = 0; j < 7; j++) {
      const u = (j - 3) / 3
      const q = k * (0.62 - 0.4 * u * u + 0.2 * dice(i * 9 + j))
      ball(s, { ...WORLD, o: add(add(o, side, u * k * 1.7), [0, 1, 0], q * 0.5) }, [q, q * 0.72, q], [1, 1, 1],
        MADE.cloud, 14, 0, 0.62)
    }
  }
}

/** The way past the flag, the storm cloud and what is on the very top. */
function upper(s: Sink): void {
  for (let q = UPPER_FROM + 1; q < (WAY.n - 3) * 0.5; q += 1.1) {
    const p = onWay(q)
    const f = turned([p.x, p.y - 0.2, p.z], Math.atan2(p.tx, p.tz))
    chunk(s, f, [upperWidth(q) / 2, 0.16, 0.52], shade(hex(0xf6e2b5), 0.92 + 0.1 * dice(q)), MADE.wood, ['-y'], 0.05)
  }
  const top: V3 = [0, PEAK - 1.2, 0]
  chunk(s, turned(top, 0.3), [2.6, 0.5, 2.6], hex(0x35c455), MADE.gloss, ['-y'], 0.15)
  const grey = hex(0x8f97ad)
  for (let i = 0; i < 9; i++) {
    const a = i * 0.75
    ball(s, { ...WORLD, o: [5.4 + Math.cos(a) * 2.6, 34.5 + Math.sin(i * 2.3) * 0.7, 5 + Math.sin(a) * 1.9] },
      [1.9, 1.35, 1.7], shade(grey, 0.82 + 0.3 * dice(i)), MADE.matte, 14)
  }
  for (let i = 0; i < 26; i++) {
    const o: V3 = [3.4 + 4.4 * dice(i), 29.5 + 4 * dice(i + 3), 3.4 + 3.6 * dice(i + 6)]
    rod(s, o, add(o, [0.05, -0.8, 0]), 0.028, hex(0x9fd0ff), MADE.glow, 4)
  }
}

/** The Heap in slices, so that only those in sight are drawn, and all that lies round it. */
const SLICES = 12
export function makeHeap(): Sink[] {
  const slices = Array.from({ length: SLICES }, () => new Sink())
  const into: Into = (x, z) => slices[Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * SLICES) % SLICES]!
  mountain(into)
  wallRow(into)
  junk(into)
  const top = new Sink()
  upper(top)
  const round = Array.from({ length: SLICES }, () => new Sink())
  const wide = new Sink()
  plain(wide, (x, z) => round[slices.indexOf(into(x, z))]!)
  clouds(wide)
  return [...slices, top, ...round, wide]
}

/** The green thing at the very top, waving, and seen from everywhere. */
export function greenThing(s: Sink, t: number): void {
  flag(s, turned([0, PEAK - 0.7, 0], 0.5), 9, 6.5, hex(0x1fbf4a), t)
}
