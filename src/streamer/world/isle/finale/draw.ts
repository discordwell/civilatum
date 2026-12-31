import { add, atIn, box, clamp, hex, lerp, mul, smooth, Sink, stamp, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { kept } from '../../draw/kept'
import { hatOf } from '../../hero/hats'
import { TOP } from '../../places/heap/gate'
import { INK } from '../../signs'
import { STUFF, type State, type World } from '../../types'
import { flap, folderGate } from '../folder'
import { cursorOf, secs } from '../cursor/state'
import { window } from '../story/window'
import { OPENS as UNFOLDS } from '../story/script'
import { crooked, isOpen, OPENS, plate, RING, ROPES } from './climb'
import { F, HOME, KNOBS, LEDGE, LIFT, LOOK, SILL } from './plan'
import type { Finale } from './state'
import { FOLDER } from './toys'
import { pointed } from './flight'
import { folded, STRIKES } from './turn'
import { crest } from './wave'

// The last window, what one rolls on of it, and what goes on there. The arrow is drawn where it always is (isle/cursor/draw.ts), and the light is the game's (light.ts).

const cream: RGB = hex(0xf7e7c3), yellow: RGB = hex(0xffc93a), white: RGB = [1, 1, 1], blue: RGB = hex(0x1b5cff), grip: RGB = hex(0xffc93a)
const { screen, arrow } = STUFF

/** A box between two corners in the window's own metres, its upper side in another colour. */
function slab(s: Sink, f: Frame, [u0, v0, w0]: V3, [u1, v1, w1]: V3, side: RGB, top = side): void {
  const mid: V3 = [(u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2], half: V3 = [(u1 - u0) / 2, (v1 - v0) / 2, (w1 - w0) / 2]
  box(s, { ...f, o: atIn(f, mid) }, half, side, screen)
  const p = (u: number, w: number): V3 => atIn(f, [u, v1 + 0.02, w])
  if (top !== side) s.quad(p(u0 + 0.12, w1 - 0.12), p(u1 - 0.12, w1 - 0.12), p(u1 - 0.12, w0 + 0.12), p(u0 + 0.12, w0 + 0.12), f.y, top, screen)
}
const A = LOOK.wide / 2, B = LOOK.high / 2
let made: Sink | null = null
/** What the window has besides: the sill round the button, and a light strip along its top. In the window's own frame. */
function ledges(): Sink {
  if (made) return made
  const s = (made = new Sink()), f: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
  const right = LIFT.u - LIFT.r - 0.1
  // Round the button it leaves room for it.
  const R = 2.9, line: [number, number, number, number][] = [[-A, HOME - R, 1.2, SILL.w], [HOME + R, right, 1.2, SILL.w], [HOME - R, HOME + R, 1.2, SILL.mid - 2.3], [HOME - R, HOME + R, SILL.mid + 2.3, SILL.w]]
  for (const [u0, u1, w0, w1] of line) slab(s, f, [u0, SILL.v - 1.3, w0], [u1, SILL.v, w1], INK, cream)
  slab(s, f, [-A, SILL.v - 1.3, SILL.w], [A, SILL.v + 0.75, SILL.w + 0.6], INK, yellow)
  slab(s, f, [right, SILL.v - 1.3, 1.2], [A, SILL.v - 0.7, SILL.w], INK, cream)
  for (let u = LEDGE.to; u < LEDGE.from - 0.1; u += 2.5) slab(s, f, [u, B - 0.4, LEDGE.w - 1.6], [Math.min(LEDGE.from, u + 2.5), B + 0.05, LEDGE.w + 1.6], cream, (u / 2.5) & 1 ? cream : hex(0xf2dcae))
  s.data = s.data.slice(0, s.n)
  return s
}
/** The handle: a plate to stand on, and what holds it on the track. */
function handle(s: Sink, f: Frame, me: Finale, st: State): void {
  const { v, w } = plate(me, st), n = 28, o: V3 = [LIFT.u, v, w], on = me.phase === 'lifts'
  const p = (i: number, r: number, y: number): V3 => atIn(f, [o[0] + Math.cos((i / n) * 2 * Math.PI) * r, o[1] + y, o[2] + Math.sin((i / n) * 2 * Math.PI) * r])
  for (let i = 0; i < n; i++) {
    const m = ((i + 0.5) / n) * 2 * Math.PI, out: V3 = add(mul(f.x, Math.cos(m)), f.z, Math.sin(m))
    s.quad(p(i, LIFT.r, -0.7), p(i + 1, LIFT.r, -0.7), p(i + 1, LIFT.r, 0), p(i, LIFT.r, 0), out, INK, screen)
    s.quad(p(i, 0, 0.01), p(i + 1, 0, 0.01), p(i + 1, LIFT.r - 0.2, 0.01), p(i, LIFT.r - 0.2, 0.01), f.y, on ? hex(0xffdf7c) : grip, screen)
    s.quad(p(i, 0, -0.7), p(i, LIFT.r, -0.7), p(i + 1, LIFT.r, -0.7), p(i + 1, 0, -0.7), mul(f.y, -1), INK, screen)
  }
  // Two marks on it: here one stands.
  for (const k of [-0.7, 0, 0.7]) slab(s, f, [o[0] - 1, v + 0.01, w + k - 0.1], [o[0] + 1, v + 0.03, w + k + 0.1], INK)
  // On the track, behind him.
  const y = Math.min(v, B - 7)
  slab(s, f, [LIFT.u - 2.5, y - 0.7, 0.4], [LIFT.u + 2.5, y + 6.2, 1.5], INK)
  slab(s, f, [LIFT.u - 2.15, y - 0.35, 1.4], [LIFT.u + 2.15, y + 5.85, 1.7], on ? hex(0xffdf7c) : grip)
  for (const k of [2, 2.8, 3.6]) slab(s, f, [LIFT.u - 1.2, y + k - 0.13, 1.7], [LIFT.u + 1.2, y + k + 0.13, 1.8], INK)
}
/** Red and white along both edges, on small posts. */
function ropes(s: Sink, f: Frame): void {
  const red: RGB = hex(0xff6b5e)
  for (const k of [-1, 1]) {
    const w = LEDGE.w + k * (LEDGE.half + 0.05)
    for (let u = LEDGE.to; u < LEDGE.from; u += 2) slab(s, f, [u, B + 0.72, w - 0.09], [u + 2, B + 0.92, w + 0.09], (u / 2) & 1 ? red : white)
    for (let u = LEDGE.to; u <= LEDGE.from; u += 8) slab(s, f, [u - 0.13, B, w - 0.13], [u + 0.13, B + 0.95, w + 0.13], INK)
  }
}
/** A wave along the frame: a hoop round it, as high as his knees. */
function wave(s: Sink, f: Frame, u: number, v: number, w0: number, w1: number, high: number): void {
  if (Math.abs(u) > A - 0.5 || high < 0.02) return
  const n = 12, line = Array.from({ length: n + 1 }, (_, i): readonly [number, number] => [lerp(w0, w1, i / n), v + high * Math.sin((i / n) * Math.PI) ** 0.45])
  for (const [by, wide, c] of [[0, 0.5, blue], [0.1, 0.26, white]] as const) for (let i = 0; i < n; i++) {
    const [[a, p], [b, q]] = [line[i]!, line[i + 1]!], at3 = (du: number, w: number, y: number): V3 => atIn(f, [u + du, y, w])
    s.quad(at3(-wide, a, v), at3(-wide, b, v), at3(-wide * 0.35, b, q + by), at3(-wide * 0.35, a, p + by), mul(f.x, -1), c, arrow)
    s.quad(at3(wide, b, v), at3(wide, a, v), at3(wide * 0.35, a, p + by), at3(wide * 0.35, b, q + by), f.x, c, arrow)
    s.quad(at3(-wide * 0.35, a, p + by), at3(-wide * 0.35, b, q + by), at3(wide * 0.35, b, q + by), at3(wide * 0.35, a, p + by), f.y, c, arrow)
  }
}
/** The circles that close in on a point: there it will strike. Seen from the front, as he is. */
function closes(s: Sink, f: Frame, u: number, v: number, w: number, k: number): void {
  const n = 40
  for (const [i, c] of [[0, white], [1, blue]] as const) {
    const r = 6.5 * (1 - k) + 0.3 + i * 0.36, p = (j: number, q: number): V3 => atIn(f, [u + Math.cos((j / n) * 2 * Math.PI) * q, v + Math.sin((j / n) * 2 * Math.PI) * q, w])
    for (let j = 0; j < n; j++) s.quad(p(j, r), p(j + 1, r), p(j + 1, r + 0.36), p(j, r + 0.36), f.z, c, arrow)
  }
}

/** So far it is there: it grows from a line high over him, up and down to where he stands, and folds back into one. */
function unfolded(me: Finale, s: State): number {
  const u = clamp((secs(s, me.open) - OPENS.clicks) / (OPENS.stands - OPENS.clicks))
  return (smooth(u) + 0.05 * Math.sin(Math.max(0, u - 0.6) * 2.5 * Math.PI)) * folded(me, s)
}
/** It trembles when the arrow has run into it. */
const shakes = (me: Finale, s: State): number => (me.stuck ? Math.exp(-secs(s, me.stuck) * 5) * Math.sin(secs(s, me.stuck) * 46) * 0.5 : 0)

function pane(me: Finale, sink: Sink, s: State): void {
  const open = unfolded(me, s)
  if (!isOpen(me, s) || open < 0.01) return
  const a = crooked(me, s), [c, n] = [Math.cos(a), Math.sin(a)]
  const f: Frame = { o: add(F.o, F.x, shakes(me, s)), x: add(mul(F.x, c), F.y, -n), y: mul(add(mul(F.y, c), F.x, n), Math.max(0.02, open)), z: F.z }
  const down = secs(s, me.press) >= STRIKES && secs(s, me.press) < STRIKES + 0.16 ? me.on : null
  // Down it stays that has shut it; and what the arrow is about to press one sees too.
  const pressed = me.shut ? 'Cancel' : me.phase === 'his' ? down : me.down.some((k) => k > 0.12) ? KNOBS[me.down.findIndex((k) => k > 0.12)]!.name : null
  window(sink, f, { ...LOOK, pressed, over: me.phase === 'his' && !me.asked ? me.on : null })
  stamp(sink, ledges(), f)
  handle(sink, f, me, s)
  if (me.slid >= ROPES) ropes(sink, f)
  for (const k of me.waves) {
    const r = 1.2 + secs(s, k.tick) * RING.fast, low = me.near[1] < 0
    for (const side of [-1, 1]) wave(sink, f, k.u + side * r, low ? SILL.v : LEDGE.v, low ? 1.4 : LEDGE.w - LEDGE.half - 0.1, low ? SILL.w : LEDGE.w + LEDGE.half + 0.1, 0.85 * Math.max(0, 1 - (r / RING.far) ** 2))
  }
  const { swat } = me
  if (swat?.kind === 'ring') {
    const k = secs(s, swat.tick) / RING.notice, low = me.near[1] < 0
    if (k > 0.1 && k < 1) closes(sink, f, swat.u, (low ? SILL.v : LEDGE.v) + 0.2, (low ? SILL.w + 0.7 : LEDGE.w + LEDGE.half + 0.15), smooth((k * 2) % 1))
  }
  if (me.asked) {
    // The one of the beginning, before the one of the end.
    const u = clamp(secs(s, me.asked) / UNFOLDS), k = u < 1 ? 1 - (1 - u) ** 3 + 0.12 * Math.sin(u * Math.PI) : 1
    window(sink, { o: atIn(F, me.answer), x: F.x, y: mul(F.y, Math.max(0.02, k)), z: F.z }, { title: 'Trash', text: ['The trash cannot be emptied.', me.says], buttons: ['OK'], wide: 47, high: 19, thick: true })
  }
}

// ---- hats that fly

const parts = new Map<string, Sink>()
function hat(id: string): Sink {
  let p = parts.get(id)
  if (!p) {
    parts.set(id, (p = new Sink()))
    hatOf(id).draw(p)
    p.data = p.data.slice(0, p.n)
  }
  return p
}
/** Where he has been in the last seconds: beside the state, as an eye is. Once a tick (index.ts). */
const trails = new WeakMap<State, { tick: number; at: V3 }[]>()
export function trailing(me: Finale, s: State): void {
  if (!me.hats.length) return void trails.delete(s)
  const line = trails.get(s) ?? [], p = s.ride.at
  line.push({ tick: s.tick, at: [p[0], p[1] + 3.4, p[2]] })
  if (line.length > 150) line.shift()
  trails.set(s, line)
}
function kite(me: Finale, sink: Sink, s: State, eye: V3): void {
  const line = trails.get(s)
  if (!me.hats.length || !line) return
  // One behind the other, a string of them, each later than the one before it.
  // They are his, and in colour whatever the island is.
  kept(sink, () => me.hats.forEach((id, i) => {
    const late = 4 + i * 3.4, q = [...line].reverse().find((k) => k.tick <= s.tick - late) ?? line[0]!
    // Right before the eye it is as small as it is far off: a duck had the whole picture.
    const t = s.tick / 60, o: V3 = [q.at[0] + Math.sin(t * 7 + i) * 0.4, q.at[1] + 0.5 + Math.sin(t * 9 + i * 1.7) * 0.5, q.at[2] + Math.cos(t * 6 + i) * 0.4]
    stamp(sink, hat(id), turned(o, t * 5 + i, Math.sin(t * 6 + i) * 0.5, 0.4 * Math.sin(t * 8 + i * 2)), clamp((Math.hypot(o[0] - eye[0], o[1] - eye[1], o[2] - eye[2]) - 3) / 8))
  }))
}

// ---- over the island

/** A ring on the ground where its tip points; and it closes when he presses. */
function target(sink: Sink, me: Finale, s: State, [x, , z]: V3, w: (x: number, z: number) => number): void {
  const r = 2 - 1.1 * smooth(1 - secs(s, me.press) / 0.4), m = 28
  for (const [k, tint] of [[0, white], [0.42, blue]] as const) for (let i = 0; i < m; i++) {
    const p = (j: number, q: number): V3 => { const [px, pz] = [x + Math.cos((j / m) * 2 * Math.PI) * q, z + Math.sin((j / m) * 2 * Math.PI) * q]; return [px, w(px, pz) + 0.12, pz] }
    sink.quad(p(i, r + k), p(i, r + k + 0.42), p(i + 1, r + k + 0.42), p(i + 1, r + k), [0, 1, 0], tint, arrow)
  }
}
/** The button lies there, tiny. It does what a pointer does that nobody finds: circles close in on it; and clicked once it is blue. */
function calls(sink: Sink, me: Finale, s: State): void {
  const k = ((s.tick - me.tick) % 80) / 80, n = 44, [x, y, z] = TOP
  const ring = (r: number, wide: number, c: RGB, up: number): void => {
    const p = (i: number, q: number): V3 => [x + Math.cos((i / n) * 2 * Math.PI) * q, y + up, z + Math.sin((i / n) * 2 * Math.PI) * q]
    for (let i = 0; i < n; i++) sink.quad(p(i, r), p(i, r + wide), p(i + 1, r + wide), p(i + 1, r), [0, 1, 0], c, STUFF.glow)
  }
  if (me.clicks) {
    ring(2.7, 0.9, blue, 0.2)
    return ring(3.6, 0.35, white, 0.2)
  }
  const r = 3 + 13 * (1 - smooth(k))
  ring(r, 0.7, hex(0x24ef63), 0.6)
  ring(r + 0.7, 0.35, white, 0.6)
}
/** Out in the sea stands a folder as large as a ship, open to the island. */
function folder(sink: Sink, me: Finale, s: State): void {
  const f = turned(FOLDER.at, FOLDER.yaw), k = 3.1, g: Frame = { o: add(f.o, f.y, -2), x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) }
  const from = sink.n
  folderGate(sink, g)
  // It is shut, opens for whoever comes with something, and falls shut over that.
  const p = me.fly.at, far = me.has?.is === 'carries' ? Math.hypot(p[0] - f.o[0], p[2] - f.o[2]) : 999, t = secs(s, me.fed)
  const open = smooth((130 - far) / 45)
  flap(sink, g, t < 0.22 ? (t / 0.22) ** 2 : 1 - open + (t < 1 ? 0.1 * Math.sin(t * 30) * Math.exp(-t * 5) : 0))
  for (let i = from; i < sink.n; i += 10) {
    const l = Math.hypot(sink.data[i + 3]!, sink.data[i + 4]!, sink.data[i + 5]!) || 1
    for (let j = 3; j < 6; j++) sink.data[i + j]! /= l
  }
}

export function drawFinale(me: Finale, sink: Sink, s: State, w: World, eye: V3): void {
  if (me.open) pane(me, sink, s)
  if (me.phase) kite(me, sink, s, eye)
  if (me.own) folder(sink, me, s)
  if (me.shut) crest(sink, s, w)
  if (me.phase === 'flies' && !me.own) calls(sink, me, s)
  const d = cursorOf(s)?.hand?.deck
  if (me.phase === 'flies' && d && !me.on && !me.has) target(sink, me, s, pointed(w, { ...d, at: me.fly.at }), (x, z) => Math.max(0, w.solid.under(x, d.at[1], z)?.y ?? 0))
}
