import { FLOATS, Sink, turned, stamp, type Frame } from '../../deadwatch/ending/mesh'
import { sculpt } from '../cast/craft/figure'
import { figuresIn, fleshed } from '../cast/craft/flesh'
import { hatOf } from '../hero/hats'
import { STUFF, type GiftKind, type RGB, type World } from '../types'
import { alone } from './pocket/draw'

// Small pictures for what lies over the world, made once and kept: the island from above, and each hat by itself. Drawn here
// by hand, triangle by triangle, for a second picture on the graphics card would cost more than all of this. All of them together
// take a second, so they are painted bit by bit (`paintOn`), ahead of time while there is nothing else to do; whoever asks for one
// that is not done gets null. (The first Esc had stood still for that second, 2026-12-30.)

/** `url` once it is painted. */
interface Picture { url: string | null; go: Generator<void, string> }
const goOn = (p: Picture, till: () => boolean): boolean => {
  while (p.url === null && !till()) {
    const { done, value } = p.go.next()
    if (done) p.url = value
  }
  return p.url !== null
}

const canvasOf = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!]
}

const maps = new WeakMap<World, Map<string, Picture>>()
const SEA: readonly RGB[] = [[0.2, 0.62, 0.86], [0.36, 0.78, 0.9], [0.62, 0.9, 0.92]]
/** Metres round the middle that the picture shows. */
export const SHOWN = 340
/** The island as it is now, places that nobody has painted yet in grey. `large`: for a window that fills the page. */
function island(w: World, finish: Readonly<Record<string, number>> = {}, large = false): Picture {
  const grey = w.map.places.map((p) => (finish[p.id] ?? 1) < 0.5)
  const name = grey.map(Number).join('') + (large ? ' large' : '')
  let all = maps.get(w)
  if (!all) maps.set(w, (all = new Map()))
  let it = all.get(name)
  if (!it) all.set(name, (it = { url: null, go: fromAbove(w, grey, large) }))
  return it
}
/** Its address, or null while it is not painted yet. */
export const islandPicture = (...of: Parameters<typeof island>): string | null => island(...of).url
function* fromAbove(w: World, grey: readonly boolean[], large: boolean): Generator<void, string> {
  const { land, map } = w
  const n = large ? 896 : 512
  const [c, g] = canvasOf(n, n)
  const out = g.createImageData(n, n)
  const at = (x: number, z: number): number => {
    const i = Math.max(0, Math.min(land.side - 1, Math.round((x + land.half) / land.cell)))
    const j = Math.max(0, Math.min(land.side - 1, Math.round((z + land.half) / land.cell)))
    return j * land.side + i
  }
  const sea = map.sea ?? -1e9
  /** Between the points of the land's grid, where the picture is finer than that: `of` numbers a point, the one at `k` of them. */
  const between = (from: Float32Array, x: number, z: number, of = 1, k = 0): number => {
    if (!large) return from[at(x, z) * of + k]!
    const [u, v] = [Math.max(0, Math.min(land.side - 1.001, (x + land.half) / land.cell)), Math.max(0, Math.min(land.side - 1.001, (z + land.half) / land.cell))]
    const [i, j] = [Math.floor(u), Math.floor(v)], q = j * land.side + i
    const [p, r] = [u - i, v - j], [a, b, c, d] = [q, q + 1, q + land.side, q + land.side + 1].map((m) => from[m * of + k]!) as [number, number, number, number]
    return (a * (1 - p) + b * p) * (1 - r) + (c * (1 - p) + d * p) * r
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x, z] = [((i + 0.5) / n * 2 - 1) * SHOWN, ((j + 0.5) / n * 2 - 1) * SHOWN]
    const k = at(x, z)
    const high = between(land.y, x, z), y = Number.isNaN(high) ? 40 : high
    const river = w.waters.some((q) => q.y > y && q.inside(x, z))
    let c3: RGB
    if (y < sea || river) c3 = river ? SEA[1] : SEA[y > -1.2 ? 2 : y > -4 ? 1 : 0]
    else {
      const road = land.road ? land.road[k] : 9
      c3 = [between(land.tint, x, z, 3), between(land.tint, x, z, 3, 1), between(land.tint, x, z, 3, 2)]
      if (grey[land.place[k]]) {
        const v = 0.7 + 0.12 * (c3[0] + c3[1] + c3[2]) / 3 - (road < 0 ? 0.16 : 0) + ((Math.floor(x / 8) + Math.floor(z / 8)) % 2 ? 0.03 : 0)
        c3 = [v * 0.97, v * 0.985, v * 1.03]
      }
      // Lit from the upper left, so that hills stand up; and a line where the land ends.
      const [a, b] = [between(land.y, x - 3, z - 3), between(land.y, x + 3, z + 3)]
      const lit = Math.max(0.72, Math.min(1.24, 1 + (b - a || 0) * 0.05))
      c3 = [c3[0] * lit, c3[1] * lit, c3[2] * lit]
      const by = large ? 1.5 : 2
      if (Math.min(between(land.y, x - by, z), between(land.y, x + by, z), between(land.y, x, z - by), between(land.y, x, z + by)) < sea) c3 = [0.19, 0.125, 0.21]
    }
    for (let k3 = 0; k3 < 3; k3++) out.data[(j * n + i) * 4 + k3] = Math.min(255, c3[k3] * 255)
    out.data[(j * n + i) * 4 + 3] = 255
    if (i % 448 === 447) yield
  }
  g.putImageData(out, 0, 0)
  return c.toDataURL()
}

const small = new Map<string, Picture>()
const INK: RGB = [0.19, 0.125, 0.21]
/** As it looks on a sticker: 72 points wide, with an ink line round it. */
function one(name: string, draw: (s: Sink) => void, front = false): Picture {
  let it = small.get(name)
  if (!it) {
    const s = new Sink()
    draw(s)
    small.set(name, (it = { url: null, go: sticker(s, 72, front) }))
  }
  return it
}
const hat = (id: string): Picture => one(id, (s) => hatOf(id).draw(s))
/** One of the six that stick in the gap (isle/pocket/). */
const gift = (kind: GiftKind): Picture => one(`gift ${kind}`, (s) => alone(s, kind))
export const hatPicture = (id: string): string | null => hat(id).url
export const giftPicture = (kind: GiftKind): string | null => gift(kind).url
/** What somebody thinks of in his bubble (Lift.want), from the front: painted by whoever asks for it, a little in each picture, until it is there. */
export function wishPicture(id: string, want: (s: Sink) => void): string | null {
  const it = one(`wish ${id}`, want, true), till = performance.now() + 3
  goOn(it, () => performance.now() > till)
  return it.url
}

/** Goes on painting whatever the window of the pause shows, until `till` says stop. True when all of it is done. */
export function paintOn(w: World, gifts: readonly GiftKind[], finish: Readonly<Record<string, number>> | undefined, large: boolean, till: () => boolean): boolean {
  if (!goOn(island(w, finish, large), till)) return false
  for (const h of w.hats) if (!goOn(hat(h.hat), till)) return false
  for (const k of gifts) if (!goOn(gift(k), till)) return false
  return true
}

/** Anything small, seen from a little above and one side, or from the `front`, fitted into a square of `n` points. */
function* sticker(one: Sink, n: number, front = false): Generator<void, string> {
  const all = new Sink()
  const f: Frame = turned([0, 0, 0], front ? 0 : -1.05)
  // The fine nets too are made bit by bit: the storm cloud's alone takes a third of a second.
  for (const it of figuresIn(one)) yield* sculpt(it, 2)
  stamp(all, fleshed(one, 2), f)
  yield
  // The picture looks along -z and 18 degrees down.
  const down = front ? 0 : 0.32, [cy, sy] = [Math.cos(down), Math.sin(down)]
  const d = all.data
  const [px, py, pz] = [new Float32Array(all.n / FLOATS), new Float32Array(all.n / FLOATS), new Float32Array(all.n / FLOATS)]
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9]
  for (let i = 0, q = 0; q < all.n; i++, q += FLOATS) {
    px[i] = d[q]
    py[i] = d[q + 1] * cy - d[q + 2] * sy
    pz[i] = d[q + 2] * cy + d[q + 1] * sy
    x0 = Math.min(x0, px[i])
    x1 = Math.max(x1, px[i])
    y0 = Math.min(y0, py[i])
    y1 = Math.max(y1, py[i])
  }
  // Twice as fine, and made smaller at the end: that is all the smoothing it needs.
  const m = n * 2
  const k = (m - 14) / Math.max(x1 - x0, y1 - y0, 0.2)
  const depth = new Float32Array(m * m).fill(-1e9)
  const rgb = new Float32Array(m * m * 3)
  const X = (i: number): number => m / 2 + (px[i] - (x0 + x1) / 2) * k
  const Y = (i: number): number => m / 2 - (py[i] - (y0 + y1) / 2) * k
  for (let t = 0; t < px.length; t += 3) {
    if (t % 3000 === 2997) yield
    const [ax, ay, bx, by, cx, cy2] = [X(t), Y(t), X(t + 1), Y(t + 1), X(t + 2), Y(t + 2)]
    const area = (bx - ax) * (cy2 - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-6) continue
    const q = t * FLOATS
    // Through glass one looks: only its far side is painted.
    if (d[q + 9] === STUFF.glass && d[q + 5]! * cy + d[q + 4]! * sy > 0) continue
    const lit = Math.max(0, d[q + 3] * -0.4 + d[q + 4] * 0.75 + d[q + 5] * 0.55)
    const own = d[q + 9] === 3 || d[q + 9] === 33 ? 1 : 0.66 + 0.42 * Math.min(1, lit * 1.3)
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy2) - 0.5)); y <= Math.min(m - 1, Math.max(ay, by, cy2) - 0.5); y++)
      for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); x <= Math.min(m - 1, Math.max(ax, bx, cx) - 0.5); x++) {
        const [u, v] = [((x + 0.5 - ax) * (cy2 - ay) - (y + 0.5 - ay) * (cx - ax)) / area, ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / area]
        if (u < 0 || v < 0 || u + v > 1) continue
        const z = pz[t] + (pz[t + 1] - pz[t]) * u + (pz[t + 2] - pz[t]) * v
        const at = y * m + x
        if (z <= depth[at]) continue
        depth[at] = z
        for (let c = 0; c < 3; c++) rgb[at * 3 + c] = d[q + 6 + c] * own
      }
  }
  const [big, g] = canvasOf(m, m)
  const out = g.createImageData(m, m)
  const R = 4
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const at = y * m + x
    if (x === 0 && y % 24 === 0) yield
    let c: RGB | null = null
    if (depth[at] > -1e8) c = [rgb[at * 3], rgb[at * 3 + 1], rgb[at * 3 + 2]]
    else {
      search: for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++)
        if (u * u + v * v <= R * R && depth[(y + v) * m + x + u] > -1e8 && x + u >= 0 && x + u < m) { c = INK; break search }
    }
    if (!c) continue
    for (let i = 0; i < 3; i++) out.data[at * 4 + i] = Math.min(255, c[i] * 255)
    out.data[at * 4 + 3] = 255
  }
  g.putImageData(out, 0, 0)
  const [small, h] = canvasOf(n, n)
  h.imageSmoothingQuality = 'high'
  h.drawImage(big, 0, 0, n, n)
  return small.toDataURL()
}
