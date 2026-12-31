import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { sculpt } from '../cast/craft/figure'
import { figuresIn, fleshed } from '../cast/craft/flesh'
import { hatOf } from '../hero/hats'
import { STUFF, type GiftKind, type RGB, type World } from '../types'
import { alone } from './pocket/draw'

// Small pictures for what lies over the world, made once and kept: the island from above, and each hat by itself. Drawn here
// by hand, triangle by triangle, for a second picture on the graphics card would cost more than all of this. They are painted bit by bit (`paintOn`), ahead of
// time; whoever asks for one that is not done gets null. (The first Esc had stood still for the second that all of them took; and then whoever pressed it within the first ten seconds, or on a
// slow phone, saw an empty sea, 2026-12-30. So the island comes first, in a tenth of the time it had taken, then every hat out of the coarse net that the world has of it anyway, and then the fine ones.)

/** `is` once it is painted. */
interface Picture<T> { is: T | null; go: Generator<void, T> }
const goOn = <T,>(p: Picture<T>, till: () => boolean): boolean => {
  while (p.is === null && !till()) {
    const { done, value } = p.go.next()
    if (done) p.is = value
  }
  return p.is !== null
}

const canvasOf = (n: number, reads = false): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas')
  c.width = c.height = n
  return [c, c.getContext('2d', { willReadFrequently: reads })!]
}

const maps = new WeakMap<World, Map<string, Picture<HTMLCanvasElement>>>()
/** Deep, not so deep and shallow, 0 to 255; and the line where the land ends. */
const SEA: readonly RGB[] = [[51, 158, 219], [92, 199, 230], [158, 230, 235]], SHORE: RGB = [48, 32, 54]
/** Metres round the middle for which the window has room, whatever else is in it; so far the picture goes, for two islets lie farther out and had been cut through; and points it is wide. */
export const SHOWN = 340, REACH = 380
const WIDE = 1000
/** The island as it is now, places that nobody has painted yet in grey. */
function island(w: World, finish: Readonly<Record<string, number>> = {}): Picture<HTMLCanvasElement> {
  const grey = w.map.places.map((p) => (finish[p.id] ?? 1) < 0.5)
  const name = grey.map(Number).join('')
  let all = maps.get(w)
  if (!all) maps.set(w, (all = new Map()))
  let it = all.get(name)
  if (!it) all.set(name, (it = { is: null, go: fromAbove(w, grey) }))
  return it
}
/** What it is painted on, or null while it is not. */
export const islandPicture = (...of: Parameters<typeof island>): HTMLCanvasElement | null => island(...of).is
function* fromAbove({ land, map, waters }: World, grey: readonly boolean[]): Generator<void, HTMLCanvasElement> {
  const { side, cell, half, y, tint, road, place } = land, metre = WIDE / (2 * REACH)
  const at = (i: number): number => (i + 0.5) / metre - REACH
  // Its colours, one for each of the land's points. (A loop within a generator is never made fast.)
  const flat = new Float32Array(side * side * 3)
  const colour = (v: number): void => {
    for (let u = 0, k = v * side; u < side; u++, k++) {
      let [r, g, b] = [tint[k * 3]!, tint[k * 3 + 1]!, tint[k * 3 + 2]!]
      if (grey[place[k]!]) {
        const c = 0.7 + 0.04 * (r + g + b) - ((road ? road[k]! : 9) < 0 ? 0.16 : 0) + ((Math.floor((u * cell - half) / 8) + Math.floor((v * cell - half) / 8)) % 2 ? 0.03 : 0)
        ;[r, g, b] = [c * 0.97, c * 0.985, c * 1.03]
      }
      flat[k * 3] = r
      flat[k * 3 + 1] = g
      flat[k * 3 + 2] = b
    }
  }
  // How high the land is at each point of the picture. Where there is a hole in it that is no number, and no sea either.
  const high = new Float32Array(WIDE * WIDE)
  const rise = (j: number): void => {
    const v = Math.max(0, Math.min(side - 1.001, (at(j) + half) / cell)), q = Math.floor(v), r = v - q
    for (let i = 0; i < WIDE; i++) {
      const u = Math.max(0, Math.min(side - 1.001, (at(i) + half) / cell)), p = Math.floor(u), k = q * side + p
      high[j * WIDE + i] = (y[k]! * (1 - r) + y[k + side]! * r) * (1 - u + p) + (y[k + 1]! * (1 - r) + y[k + side + 1]! * r) * (u - p)
    }
  }
  const [paper, g] = canvasOf(WIDE), out = g.createImageData(WIDE, WIDE), sea = map.sea ?? -1e9, by = Math.round(1.5 * metre), slope = Math.round(cell * metre)
  const vote = voter(flat, land), mine = new Float32Array(3), other = new Float32Array(3), across = new Float32Array(WIDE * 3), down = new Float32Array(3)
  const midst = (u: number): number => Math.max(1, Math.min(side - 2, Math.round(u))), counts = (u: number, n: number): number => Math.exp(-((midst(u) + n - 1 - u) ** 2) * 1.1)
  for (let i = 0; i < WIDE * 3; i++) across[i] = counts((at(Math.floor(i / 3)) + half) / cell, i % 3)
  const paint = (j: number): void => {
    const z = at(j), here = waters.filter(({ box }) => !box || (z >= box[1] && z <= box[3])), pixels = out.data
    const near = [-by, by, j < by ? 0 : -by * WIDE, j + by < WIDE ? by * WIDE : 0], over = Math.min(j, slope) * WIDE, under = Math.min(WIDE - 1 - j, slope) * WIDE
    const v = (z + half) / cell, q = Math.max(0, Math.min(side - 2, Math.floor(v))), f = Math.min(1, v - q), row = midst(v) * side
    for (let n = 0; n < 3; n++) down[n] = counts(v, n)
    for (let i = 0; i < WIDE; i++) {
      const k = j * WIDE + i, h = high[k]!
      let c: ArrayLike<number> | null = null, lit = 1
      if (here.some((w) => w.y > h && w.inside(at(i), z))) c = SEA[1]!
      else if (h < sea) c = SEA[h > -1.2 ? 2 : h > -4 ? 1 : 0]!
      else for (const m of near) if (high[k + m]! < sea) c = SHORE
      if (!c) {
        const u = (at(i) + half) / cell, p = Math.max(0, Math.min(side - 2, Math.floor(u))), o = q * side + p, e = Math.min(1, u - p), own = row + midst(u)
        // Points of the picture to the edge of the road.
        const d = road ? ((road[o]! * (1 - e) + road[o + 1]! * e) * (1 - f) + (road[o + side]! * (1 - e) + road[o + side + 1]! * e) * f) * metre : 99
        vote(own, across, i * 3, down, d < 9 * metre ? d < 0 : null, mine)
        if (Math.abs(d) < 0.5) {
          vote(own, across, i * 3, down, d >= 0, other)
          for (let n = 0; n < 3; n++) mine[n] = mine[n]! * (0.5 + Math.abs(d)) + other[n]! * (0.5 - Math.abs(d))
        }
        c = mine
        // Lit from the upper left, so that hills stand up.
        lit = 255 * Math.max(0.72, Math.min(1.24, 1 + (high[k + under + Math.min(WIDE - 1 - i, slope)]! - high[k - over - Math.min(i, slope)]! || 0) * 0.04))
      }
      pixels[k * 4] = c[0]! * lit
      pixels[k * 4 + 1] = c[1]! * lit
      pixels[k * 4 + 2] = c[2]! * lit
      pixels[k * 4 + 3] = 255
    }
  }
  for (const [n, one] of [[side, colour], [WIDE, rise], [WIDE, paint]] as const) for (let j = 0; j < n; j++) {
    one(j)
    if (j % 16 === 15) yield
  }
  g.putImageData(out, 0, 0)
  return paper
}

/** How near two colours are to being one, 1 to 0: a road and a meadow are two, a meadow in two greens is one. */
const alike = (c: Float32Array, a: number, b: number): number => Math.max(0, 1 - ((c[a]! - c[b]!) ** 2 + (c[a + 1]! - c[b + 1]!) ** 2 + (c[a + 2]! - c[b + 2]!) ** 2) * 40)
/**
 * The colour between the points of the land. The nine round it say it, the nearer the more; where they are of several colours they vote, those of one colour together, and beside a road only those have a voice who are
 * on the same side of its edge. So a road, a beach and a layer of the mountain end in a line and not in stairs (2026-12-31). It asks for the middle one of the nine, how much each column and each row of them counts, and
 * the side of the road, if that is near.
 */
function voter(c: Float32Array, { side, road }: World['land']): (own: number, across: Float32Array, i: number, down: Float32Array, on: boolean | null, out: Float32Array) => void {
  const at = Int32Array.from({ length: 9 }, (_, n) => (Math.floor(n / 3) - 1) * side + (n % 3) - 1), pull = new Float32Array(9)
  /** Whether there is more than one colour round a point: 1 yes, 2 no, 0 nobody has asked. */
  const mixed = new Uint8Array(side * side)
  return (own, across, i, down, on, out) => {
    let all = 0
    for (let n = 0; n < 9; n++) all += pull[n] = on === null || road![own + at[n]!]! < 0 === on ? across[i + (n % 3)]! * down[(n / 3) | 0]! : 0
    if (!all) for (let n = 0; n < 9; n++) pull[n] = across[i + (n % 3)]! * down[(n / 3) | 0]!
    if (!mixed[own]) {
      mixed[own] = 2
      for (let n = 0; n < 9; n++) if (alike(c, own * 3, (own + at[n]!) * 3) < 0.55) mixed[own] = 1
    }
    let [best, most] = [own, 0]
    // Whoever is far off in a corner is not elected, but has his vote.
    if (mixed[own] === 1) for (let n = 0; n < 9; n++) if (pull[n]! > 0.3) {
      let sum = 0
      for (let m = 0; m < 9; m++) if (pull[m]! > 0.02) sum += pull[m]! * alike(c, (own + at[n]!) * 3, (own + at[m]!) * 3)
      if (sum > most) (best = own + at[n]!), (most = sum)
    }
    let r = 0, g = 0, b = 0, weight = 0
    for (let n = 0; n < 9; n++) {
      const a = (own + at[n]!) * 3, w = most ? pull[n]! * alike(c, best * 3, a) : pull[n]!
      weight += w
      r += c[a]! * w
      g += c[a + 1]! * w
      b += c[a + 2]! * w
    }
    out[0] = r / weight
    out[1] = g / weight
    out[2] = b / weight
  }
}

const small = new Map<string, Picture<string>>()
/** As it looks on a sticker, with an ink line round it; out of its coarsest net, or out of a finer one. */
function one(name: string, fine: number, draw: (s: Sink) => void, view = ASIDE): Picture<string> {
  let it = small.get(`${name} ${fine}`)
  if (!it) {
    const s = new Sink()
    draw(s)
    small.set(`${name} ${fine}`, (it = { is: null, go: sticker(s, fine, view) }))
  }
  return it
}
const hat = (id: string, fine: number): Picture<string> => one(id, fine, (s) => hatOf(id).draw(s))
/** One of the six that stick in the gap (isle/pocket/). */
const gift = (kind: GiftKind, fine: number): Picture<string> => one(`gift ${kind}`, fine, (s) => alone(s, kind))
/** The best there is by now. */
export const hatPicture = (id: string): string | null => hat(id, 1).is ?? hat(id, 0).is
export const giftPicture = (kind: GiftKind): string | null => gift(kind, 1).is ?? gift(kind, 0).is
/** What somebody thinks of in his bubble (Lift.want), from the front: painted by whoever asks for it, a little in each picture. */
export function wishPicture(id: string, want: (s: Sink) => void): string | null {
  const till = performance.now() + 3, late = (): boolean => performance.now() > till
  const [rough, good] = [one(`wish ${id}`, 0, want, FRONT), one(`wish ${id}`, 1, want, FRONT)]
  if (goOn(rough, late)) goOn(good, late)
  return good.is ?? rough.is
}

/** Goes on painting whatever the window of the pause shows, until `till` says stop. True when all of it is done. */
export function paintOn(w: World, gifts: readonly GiftKind[], finish: Readonly<Record<string, number>> | undefined, till: () => boolean): boolean {
  if (!goOn(island(w, finish), till)) return false
  for (const fine of [0, 1]) {
    for (const h of w.hats) if (!goOn(hat(h.hat, fine), till)) return false
    for (const k of gifts) if (!goOn(gift(k, fine), till)) return false
  }
  return true
}

/** So many points wide it is, painted twice as fine, and so thick its line is there. */
const STICKER = 72, FINE = STICKER * 2, LINE = 4
/** It is seen from one side, and from a little above; or from the front, as it hangs in a bubble. */
type View = readonly [sideC: number, sideS: number, upC: number, upS: number]
const ASIDE: View = [Math.cos(1.05), Math.sin(1.05), Math.cos(0.32), Math.sin(0.32)], FRONT: View = [1, 0, 1, 0]
/** Anything small, fitted into its square. */
function* sticker(one: Sink, fine: number, view: View): Generator<void, string> {
  // The nets too are made bit by bit: the storm cloud's alone takes a tenth of a second.
  for (const it of figuresIn(one)) yield* sculpt(it, fine)
  const { data, n } = fleshed(one, fine)
  yield
  const depth = new Float32Array(FINE * FINE).fill(-1e9), rgba = new Uint8ClampedArray(FINE * FINE * 4)
  print(data, n, depth, rgba, view)
  yield
  outlined(depth, rgba)
  // Four points become one: that is all the smoothing it needs.
  const [c, g] = canvasOf(STICKER, true), out = g.createImageData(STICKER, STICKER)
  for (let y = 0; y < STICKER; y++) for (let x = 0; x < STICKER; x++) {
    const to = (y * STICKER + x) * 4, a = (y * 2 * FINE + x * 2) * 4
    let [r, gr, b, full] = [0, 0, 0, 0]
    for (const k of [a, a + 4, a + FINE * 4, a + FINE * 4 + 4]) if (rgba[k + 3]) {
      r += rgba[k]!
      gr += rgba[k + 1]!
      b += rgba[k + 2]!
      full++
    }
    if (full) out.data.set([r / full, gr / full, b / full, (full * 255) / 4], to)
  }
  g.putImageData(out, 0, 0)
  return c.toDataURL()
}

/** Its triangles, each in one colour. */
function print(d: Float32Array, n: number, depth: Float32Array, rgba: Uint8ClampedArray, [SIDE_C, SIDE_S, UP_C, UP_S]: View): void {
  const p = new Float32Array((n / FLOATS) * 3)
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9]
  for (let i = 0, q = 0; q < n; i += 3, q += FLOATS) {
    const z = SIDE_S * d[q]! + SIDE_C * d[q + 2]!, x = SIDE_C * d[q]! - SIDE_S * d[q + 2]!, y = d[q + 1]! * UP_C - z * UP_S
    p[i] = x
    p[i + 1] = y
    p[i + 2] = z * UP_C + d[q + 1]! * UP_S
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y)
  }
  const k = (FINE - 2 * LINE - 6) / Math.max(x1 - x0, y1 - y0, 0.2)
  for (let i = 0; i < p.length; i += 3) {
    p[i] = FINE / 2 + (p[i]! - (x0 + x1) / 2) * k
    p[i + 1] = FINE / 2 - (p[i + 1]! - (y0 + y1) / 2) * k
  }
  for (let t = 0, q = 0; t < p.length; t += 9, q += 3 * FLOATS) {
    const ax = p[t]!, ay = p[t + 1]!, bx = p[t + 3]!, by = p[t + 4]!, cx = p[t + 6]!, cy = p[t + 7]!
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-6) continue
    const nz = SIDE_S * d[q + 3]! + SIDE_C * d[q + 5]!, stuff = d[q + 9]!
    // Through glass one looks: only its far side is painted.
    if (stuff === STUFF.glass && nz * UP_C + d[q + 4]! * UP_S > 0) continue
    const lit = Math.max(0, (SIDE_C * d[q + 3]! - SIDE_S * d[q + 5]!) * -0.4 + d[q + 4]! * 0.75 + nz * 0.55)
    const own = 255 * (stuff === 3 || stuff === 33 ? 1 : 0.66 + 0.42 * Math.min(1, lit * 1.3))
    const right = Math.min(FINE - 1, Math.max(ax, bx, cx) - 0.5), foot = Math.min(FINE - 1, Math.max(ay, by, cy) - 0.5)
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)); y <= foot; y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); x <= right; x++) {
      const u = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / area, v = ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / area
      if (u < 0 || v < 0 || u + v > 1) continue
      const z = p[t + 2]! + (p[t + 5]! - p[t + 2]!) * u + (p[t + 8]! - p[t + 2]!) * v, at = y * FINE + x
      if (z <= depth[at]!) continue
      depth[at] = z
      for (let c = 0; c < 3; c++) rgba[at * 4 + c] = d[q + 6 + c]! * own
      rgba[at * 4 + 3] = 255
    }
  }
}

/** Ink, `LINE` points out from wherever it ends. */
function outlined(depth: Float32Array, rgba: Uint8ClampedArray): void {
  const is = (at: number): boolean => depth[at]! > -1e8
  for (let y = LINE; y < FINE - LINE; y++) for (let x = LINE; x < FINE - LINE; x++) {
    const at = y * FINE + x
    if (!is(at) || (is(at - 1) && is(at + 1) && is(at - FINE) && is(at + FINE))) continue
    for (let v = -LINE; v <= LINE; v++) for (let u = -LINE; u <= LINE; u++) {
      const to = at + v * FINE + u
      if (u * u + v * v > LINE * LINE || is(to)) continue
      rgba.set(SHORE, to * 4)
      rgba[to * 4 + 3] = 255
    }
  }
}
