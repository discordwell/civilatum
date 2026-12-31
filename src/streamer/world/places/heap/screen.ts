import { add, box, cross, FLOATS, hex, mul, Sink, stamp, turned, unit } from '../../../deadwatch/ending/mesh'
import * as P from '../../../roll/props'
import { block, Distant } from '../../../roll/props/kit'
import { find } from '../../isle/finds'
import { storyOf } from '../../isle/story/story'
import { write } from '../../signs'
import { STUFF, type Frame, type RGB, type Site, type State, type V3 } from '../../types'

// The old monitor in the north side of the mountain. It is still on, and shows what everybody has on his desk: the trash. Its
// pointer does whatever he does down there on the pad.

/** Its case, and the glass that looks north over the mouse pad. */
export const CASE = { x: 17, y0: 6.5, y1: 32, z0: -70, z1: -50 }
/** The air slots across its top, each `wide`; one of them is broken, and somebody lives below it. */
const SLOT = 1.4
export const SLOTS = [0, 1, 2, 3, 4].map((i) => -66.6 + i * 3.6)
const BROKEN = 3
/** The floor of the room in it: 6 m under its top. */
export const ROOM = 25
/** A flap in its east side, on that floor. */
export const FLAP = { z0: -63.6, z1: -59.4, y: 28.6 }
/** The pencil from its top to the wide way. */
const PENCIL: readonly [V3, V3] = [[-9.4, 31.97, -54.2], [-8.3, 36.3, -43]]

const grey = hex(0xe2d6c2), shade = hex(0xb9aa97), dark = hex(0x231f3d), ink = hex(0x302035), white = hex(0xfffaf0), sky = hex(0x3f8fe0), pane = hex(0xf2ede0),
  bar = hex(0x2a52b8), knob = hex(0xc9c2d6), red = hex(0xf0453c), green = hex(0x24b45a), yellow = hex(0xffc928)
const FLAT = 3

/** On the glass: metres to the right of its middle for whoever stands before it, and up; `w` towards him. */
export const GLASS: Frame = { o: [0, 20, -70.32], x: [-1, 0, 0], y: [0, 1, 0], z: [0, 0, -1] }
const W = 14, H = 10.5
const on = (u: number, v: number, w = 0): V3 => add(add(add(GLASS.o, GLASS.x, u), GLASS.y, v), GLASS.z, w)
const patch = (s: Sink, u: number, v: number, a: number, b: number, w: number, c: RGB): void =>
  s.quad(on(u - a, v - b, w), on(u + a, v - b, w), on(u + a, v + b, w), on(u - a, v + b, w), GLASS.z, c, FLAT)
const text = (s: Sink, u: number, v: number, w: number, t: string, high: number, colour = ink): void =>
  void write(s, { ...GLASS, o: on(u, v, w) }, t, { high, colour, wobble: 0.4, fat: 0.62, stuff: FLAT })
const triangle = (s: Sink, pts: readonly V3[], c: RGB): void => {
  s.room(3)
  for (const p of pts) s.corner(p[0], p[1], p[2], GLASS.z[0], GLASS.z[1], GLASS.z[2], c, FLAT)
}

/** The window's inside, in which things scroll. */
const INSIDE = { u0: -12.4, u1: 9.6, v0: -7.1, v1: 5.6 }
/** Its arrows, up and down: where on the glass. */
export const ARROW = { u: 11.2, up: 5.6, down: -6.4, r: 1.5 }
const ROWS = 3.95, COLUMNS = 5

function case_(s: Sink): void {
  const { x, y0, y1, z0, z1 } = CASE
  const slab = (za: number, zb: number, x0 = -x, x1 = x): void =>
    box(s, turned([(x0 + x1) / 2, y1 - 0.5, (za + zb) / 2], 0), [(x1 - x0) / 2, 0.5, (zb - za) / 2], grey, STUFF.gloss)
  let from = z0
  SLOTS.forEach((z, i) => {
    slab(from, z)
    // The broken one is wider, on the side where one does not have to go.
    if (i === BROKEN) slab(z + SLOT, z + 2.6, -x, 0)
    from = z + (i === BROKEN ? 2.6 : SLOT)
  })
  slab(from, z1)
  const mid = (y0 + y1) / 2 - 0.5, tall = (y1 - y0) / 2 - 0.5
  // Under the slots lies a grille, so that a wheel sits in them and falls no further; but not under the broken one.
  SLOTS.forEach((z, i) => box(s, turned([i === BROKEN ? -x / 2 : 0, y1 - 1.35, z + SLOT / 2], 0),
    [i === BROKEN ? x / 2 : x - 1, 0.1, SLOT / 2 + 0.2], dark, STUFF.metal))
  // Its sides; in the east one a flap.
  const wall = (side: number, a: number, b: number, low: number, high: number): void =>
    box(s, turned([side * (x - 0.6), (low + high) / 2, (a + b) / 2], 0),
      [0.6, (high - low) / 2, (b - a) / 2], grey, STUFF.gloss)
  wall(-1, z0, z1, y0, y1 - 1)
  wall(1, z0, FLAP.z0, y0, y1 - 1)
  wall(1, FLAP.z1, z1, y0, y1 - 1)
  wall(1, FLAP.z0, FLAP.z1, y0, ROOM)
  wall(1, FLAP.z0, FLAP.z1, FLAP.y, y1 - 1)
  box(s, turned([0, mid, z1 - 0.6], 0), [x - 1.2, tall, 0.6], shade, STUFF.gloss)
  box(s, turned([0, mid, z0 + 1.1], 0), [x - 1.2, tall, 0.8], dark, STUFF.gloss)
}

/** The rounded frame round the glass, the knobs below it, and a sticker. */
function frame(s: Sink): void {
  const f = turned([0, 19.2, -70.1], 0)
  const rim = (o: V3, r: V3): void => block(s, { ...f, o }, r, grey, 0.5, STUFF.gloss)
  rim([0, 31.2, -70.2], [17.6, 1.1, 1])
  rim([0, 7.9, -70.2], [17.6, 1.5, 1])
  for (const k of [-1, 1]) rim([15.9 * k, 19.4, -70.2], [1.7, 12.4, 1])
  for (const [u, r] of [[-12.6, 0.42], [-11.3, 0.42]] as const)
    box(s, { ...GLASS, o: on(u, -12, 1.05) }, [r, r, 0.12], shade, STUFF.gloss)
  box(s, { ...GLASS, o: on(12.6, -12, 1.05) }, [0.7, 0.34, 0.12], green, STUFF.gloss)
}

/** The desk behind the window: a plate with studs, his wallpaper. */
function still(s: Sink): void {
  patch(s, 0, 0, W, H, 0, sky)
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) patch(s, -12.4 + i * 3.1, -9.2 + j * 3.1, 0.62, 0.5, 0.01, hex(0x57a2ea))
}
/** The window, its frame and its buttons. */
function pane_(s: Sink): void {
  patch(s, 0.25, -0.75, 13.2, 9.1, 0.02, dark)
  patch(s, 0, -0.5, 13.2, 9.1, 0.03, pane)
  patch(s, 0, 7.45, 13.2, 1.15, 0.04, bar)
  text(s, -8.6, 7.4, 0.08, 'Trash (2)', 1.35, white)
  patch(s, 11.9, 7.45, 0.85, 0.75, 0.05, red)
  text(s, 11.9, 7.45, 0.1, 'X', 1, white)
  patch(s, ARROW.u, -0.4, 1.5, 7.5, 0.04, hex(0xdcd5e6))
  for (const [v, k] of [[ARROW.up, 1], [ARROW.down, -1]] as const) {
    patch(s, ARROW.u, v, ARROW.r, ARROW.r, 0.05, white)
    triangle(s, [on(ARROW.u - 0.85, v - 0.5 * k, 0.07), on(ARROW.u + 0.85, v - 0.5 * k, 0.07), on(ARROW.u, v + 0.8 * k, 0.07)], ink)
  }
  patch(s, -6.4, -8.55, 5.4, 0.8, 0.05, knob)
  text(s, -6.4, -8.55, 0.08, 'Empty Trash', 1.05)
}

const THINGS: readonly ((s: Sink) => void)[] = [(s) => P.cone(s), (s) => P.barrel(s), (s) => P.brick(s, undefined, 0), (s) => P.flamingo(s), (s) => P.suitcase(s, undefined, 1), (s) => P.tyre(s), (s) => P.carton(s),
  (s) => P.paperBall(s), (s) => P.wagonWheel(s), (s) => P.roadSign(s, undefined, 0), (s) => P.folder(s), (s) => P.tent(s), (s) => P.brick(s, undefined, 2), (s) => P.cone(s), (s) => P.suitcase(s, undefined, 0),
  (s) => P.deckChair(s), (s) => P.barrel(s), (s) => P.flamingo(s), (s) => P.carton(s), (s) => P.tyre(s)]
const icons = new Map<string, Sink>()
/** Each of them as large as the others, its foot in the origin, and painted as if it shone. `far`: with the few corners one sees from far away. */
function icon(i: number, far = false): Sink {
  const key = `${i} ${far}`
  const had = icons.get(key)
  if (had) return had
  const part = far ? new Distant() : new Sink()
  THINGS[i]!(part)
  let [low, high, wide] = [Infinity, -Infinity, 0]
  for (let k = 0; k < part.n; k += FLOATS) {
    low = Math.min(low, part.data[k + 1]!)
    high = Math.max(high, part.data[k + 1]!)
    wide = Math.max(wide, Math.abs(part.data[k]!))
    part.data[k + 9] = FLAT
    // Its own shadow, painted on: the sides away from the light a little darker.
    const l = 0.72 + 0.28 * Math.max(0, part.data[k + 4]! * 0.6 + part.data[k + 5]! * 0.8 + 0.3)
    for (let a = 6; a < 9; a++) part.data[k + a]! *= Math.min(1, l)
  }
  const k = 2.5 / Math.max(high - low, wide * 2)
  const out = new Sink()
  stamp(out, part, turned([0, -((low + high) / 2) * k, 0], 0), k)
  icons.set(key, out)
  return out
}

/** What it asks: whether to empty it; a bar that fills; and what is left then. */
export const ASK = { yes: { u: 3.6, v: -1.9 }, no: { u: -3.6, v: -1.9 }, empty: { u: -6.4, v: -8.55 }, shut: { u: 11.9, v: 7.45 } }
export interface Trash { does: 'open' | 'asks' | 'empties' | 'shut'; since: number; items: number }
const drawn = new Map<string, Sink>()
const once = (id: string, make: (s: Sink) => void): Sink => {
  let part = drawn.get(id)
  if (!part) make((part = new Sink())), drawn.set(id, part)
  return part
}
const lay = (sink: Sink, part: Sink): void => stamp(sink, part, turned([0, 0, 0], 0))

function asks(sink: Sink, trash: Trash, age: number): void {
  lay(sink, once('box', (s) => {
    patch(s, -0.95, 0.35, 8.6, 4.1, 0.62, ink)
    patch(s, -1.2, 0.6, 8.6, 4.1, 0.66, white)
    patch(s, -1.2, 4, 8.6, 0.7, 0.7, bar)
  }))
  if (trash.does === 'empties') {
    lay(sink, once('bar', (s) => patch(s, -1.2, -1, 7, 0.9, 0.72, knob)))
    const u = Math.min(1, age / 80)
    patch(sink, -1.2 - 6.8 * (1 - u), -1, 6.8 * u, 0.7, 0.75, green)
  } else for (const [k, t] of [['no', 'Cancel'], ['yes', 'Empty']] as const) lay(sink, once(k, (s) => {
    patch(s, ASK[k].u, ASK[k].v, 2.7, 0.95, 0.72, knob)
    text(s, ASK[k].u, ASK[k].v, 0.76, t, 1.1)
  }))
  const line = trash.does === 'empties' ? `${trash.items.toLocaleString('en-US')} items` : `Empty Trash? ${trash.items.toLocaleString('en-US')} items`
  lay(sink, once(line, (s) => write(s, { ...GLASS, o: on(-1.2, 1.5, 0.74) }, line, { high: 1.25, wide: 15.5, lines: 1, colour: ink, wobble: 0.4, fat: 0.62, stuff: FLAT })))
}

/** What moves on it: the things as they scroll, what it asks, and the pointer. `up`: how far it is scrolled, 0 to 1. */
export function picture(sink: Sink, s: State, up: number, pad: { u: number; v: number } | null, asleep: boolean, trash: Trash): void {
  if (asleep) return patch(sink, 0, 0, W, H, 0.4, dark)
  if (trash.does === 'shut') return pointer(sink, s, pad)
  lay(sink, once('window', pane_))
  things(sink, up)
  if (trash.does !== 'open') asks(sink, trash, s.tick - trash.since)
  pointer(sink, s, pad)
}

/** The window and what is in it, for whoever is too far away to see him on the pad. */
export function afar(sink: Sink, trash: Trash, up: number, asleep: boolean): void {
  if (asleep) return patch(sink, 0, 0, W, H, 0.4, dark)
  if (trash.does === 'shut') return
  lay(sink, once(`afar ${up}`, (s) => {
    pane_(s)
    things(s, up, true)
    // One thing lies on the other by a centimetre, and from so far away that is nothing: here it is six.
    for (let i = 2; i < s.n; i += FLOATS) s.data[i] = GLASS.o[2] + (s.data[i]! - GLASS.o[2]) * 6
  }))
}

function things(sink: Sink, up: number, far = false): void {
  const shift = up * ROWS * 2 - 0.2
  for (let i = 0; i < THINGS.length; i++) {
    const [c, r] = [i % COLUMNS, Math.floor(i / COLUMNS)]
    const v = INSIDE.v1 - 2 - r * ROWS + shift
    const size = Math.min(1, Math.max(0, (v - INSIDE.v0 - 0.4) / 1.4), Math.max(0, (INSIDE.v1 - 0.4 - v) / 1.4))
    if (size < 0.05) continue
    const u = INSIDE.u0 + 2.2 + c * 4.4
    // Flat as a sticker on the glass, turned a little.
    const f = turned([0, 0, 0], 0.45)
    const lies = (d: V3): V3 => add(add(mul(GLASS.x, d[0]), GLASS.y, d[1]), GLASS.z, d[2] * 0.03)
    stamp(sink, icon(i, far), { o: on(u, v + 0.35, 0.16), x: lies(f.x), y: lies(f.y), z: lies(f.z) }, size)
    patch(sink, u, v - 1.45, 1.2 * size, 0.13 * size, 0.06, knob)
  }
  patch(sink, ARROW.u, 3.1 - up * 6.2, 1.1, 1, 0.06, knob)
}

/** The pointer: it goes where he goes and leans as he leans. Nobody says a word about its helmet. */
function pointer(sink: Sink, s: State, pad: { u: number; v: number } | null): void {
  const t = s.tick / 60
  const away = !pad
  // It is the one that has a window open out there now (isle/story): there is only one of it.
  if (away && storyOf(s)?.show) return
  const [u, v] = pad ? [pad.u, pad.v] : [-10.6, 8.9]
  const r = s.ride
  const lean = away ? Math.sin(t * 1.4) * 0.12 : s.fall ? 1.5 : r.kind === 'wheel' ? r.lean * 1.4 : 0
  const hop = !away && !s.fall && r.kind === 'wheel' && r.air ? 0.4 : 0
  const [c, d] = [Math.cos(lean), Math.sin(lean)]
  const at = (x: number, y: number, w: number): V3 => on(u + x * c + y * d, v + hop + y * c - x * d, w)
  const shape = (grow: number, w: number, tint: RGB): void => {
    const g = grow
    // An arrow: its tip where he is.
    triangle(sink, [at(-g, 0.6 * g + 0.1, w), at(-g, -3.5 - g * 1.6, w), at(2.6 + g * 1.7, -2.5 - g * 0.3, w)], tint)
    sink.quad(at(0.42 - g, -2.5, w), at(1.0 - g * 0.8, -4 - g, w), at(1.75 + g, -3.7 - g, w), at(1.25 + g, -2.3, w), GLASS.z, tint, FLAT)
  }
  shape(0.26, 0.9, ink)
  shape(0, 0.95, white)
  // A small yellow helmet.
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * Math.PI, ((i + 1) / 8) * Math.PI]
    const p = (q: number, k: number): V3 => at(0.35 + Math.cos(q) * k, 0.02 + Math.sin(q) * k * 0.85, k > 0.95 ? 1 : 1.05)
    triangle(sink, [at(0.35, 0.02, 1), p(a, 1.05), p(b, 1.05)], ink)
    triangle(sink, [at(0.35, 0.02, 1.05), p(a, 0.84), p(b, 0.84)], yellow)
  }
  sink.quad(at(-0.7, -0.12, 1.06), at(1.55, -0.12, 1.06), at(1.55, 0.1, 1.06), at(-0.7, 0.1, 1.06), GLASS.z, yellow, FLAT)
}

export function screen(site: Site): void {
  site.draw(case_, { solid: true, floor: 'metal', seen: 900 })
  site.draw((s) => box(s, turned([0, 20, -70], 0), [17.5, 13, 0.3], dark), { solid: 'only', floor: 'glass' })
  site.draw(frame, { seen: 900 })
  site.draw(still, { seen: 900 })
  site.draw((s) => {
    const [a, b] = PENCIL
    const go = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const f: Frame = { o: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.5, (a[2] + b[2]) / 2], x: go, y: cross(cross(go, [0, 1, 0]), go), z: cross(go, [0, 1, 0]) }
    pencil(s, f, 6.1)
  }, { solid: true, floor: 'wood', seen: 400 })
  // What is written over the flap in its side.
  const wall: Frame = { o: [CASE.x + 0.62, FLAP.y + 1.15, (FLAP.z0 + FLAP.z1) / 2], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }
  site.draw((s) => {
    box(s, wall, [3.6, 0.95, 0.06], white, STUFF.paper)
    write(s, { ...wall, o: add(wall.o, wall.z, 0.08) }, 'do not unplug', { high: 0.95, seed: 8 })
  }, { seen: 200 })
  // The flap itself, up and open: a square of the case on a hinge.
  site.draw((s) => box(s, turned([CASE.x + 1.6, FLAP.y + 0.1, (FLAP.z0 + FLAP.z1) / 2], 0, 0, 0.25),
    [1.7, 0.09, (FLAP.z1 - FLAP.z0) / 2], shade, STUFF.metal), { seen: 200 })
  find(site, 'cuckoo', 14.2, -52.4, { y: CASE.y1, abs: true })
}

/** A yellow pencil, along x, its point forward: two metres wide and half as high, or with `thick` a real one. */
export function pencil(s: Sink, f: Frame, half: number, thick = 1): void {
  const side = (x0: number, x1: number, r0: number, r1: number, c: readonly RGB[]): void => {
    const p = (x: number, a: number, r: number): V3 => add(add(add(f.o, f.x, x), f.y, Math.max(-1, Math.min(1, Math.sin(a) / Math.sin(Math.PI / 3))) * 0.5 * (r > 0.9 ? 1 : r)), f.z, Math.cos(a) * r * 1.16)
    for (let i = 0; i < 6; i++) {
      const [a, b] = [(i / 6) * 2 * Math.PI, ((i + 1) / 6) * 2 * Math.PI]
      const m = (a + b) / 2
      const n = unit(add(mul(f.y, Math.sin(m)), f.z, Math.cos(m)))
      s.quad(p(x0, a, r0), p(x0, b, r0), p(x1, b, r1), p(x1, a, r1), n, c[i % c.length]!, STUFF.gloss)
    }
  }
  side(-half + 1.5, half - 2.2, 1, 1, [hex(0xffc22e), hex(0xf2a81d)])
  side(-half + 0.8, -half + 1.5, 1.03, 1.03, [hex(0x9ab0c9), hex(0x7d92b0)])
  side(-half, -half + 0.8, 0.98, 0.98, [hex(0xff8a94)])
  side(half - 2.2, half - 0.7, 1, 0.34, [hex(0xf3cf9a), hex(0xe0b57c)])
  side(half - 0.7, half, 0.34, 0.06, [ink])
}
