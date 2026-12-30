import { add, cross, dice, dot, FLOATS, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { Distant } from '../../../roll/props/kit'
import { STUFF } from '../../types'
import { clamp, mix, rise } from '../../land/noise'
import { highAt, trackAt, TUNNEL } from './line'

// The tunnel was not made in time, so it is a traffic cone, 40 m long, on its side. The road goes in at its foot and comes out
// of its tip. It is rubber: one can drive a good way up its wall, and somebody small can roll along its back.

export const ORANGE: RGB = [1, 0.376, 0.094]
export const CREAM: RGB = [1, 0.96, 0.843]
export const BLACK: RGB = [0.13, 0.14, 0.2]

const [WIDE, THIN] = [10.5, 3.8]
/** Half the width of its floor at both ends. */
const [IN, OUT] = [6, 3.5]
const up = (r: number, half: number): number => Math.sqrt(r * r - half * half)

const [front, back] = [trackAt(TUNNEL.mouth), trackAt(TUNNEL.tip)]
const mouth: V3 = add(front.at, [0, up(WIDE, IN), 0])
const tip: V3 = add(back.at, [0, up(THIN, OUT), 0])
export const LONG = Math.hypot(...sub(tip, mouth))
/** x from the mouth to the tip, y up and square to it, z to the right as one drives. */
const x = unit(sub(tip, mouth))
const z = unit(cross(x, [0, 1, 0]))
export const GIANT: Frame = { o: mouth, x, y: cross(z, x), z }
/** How wide its tip is, to one side. */
export const tipOf = THIN
export const radiusAt = (along: number): number => mix(WIDE, THIN, along / LONG)
/** Half the road in it, at a point of the track between its mouth and its tip. */
export function floorAt(s: number): number {
  const u = Math.min(1, Math.max(0, (s - TUNNEL.mouth) / (TUNNEL.tip - TUNNEL.mouth)))
  const r = mix(WIDE, THIN, u)
  const h = mix(mouth[1], tip[1], u) - highAt(s)
  return Math.sqrt(Math.max(1, r * r - h * h))
}

/** How far along it a point is, and where from its axis. */
function inside(at: V3): { along: number; out: V3; far: number } {
  const d = sub(at, GIANT.o), along = dot(d, x), out = add(d, x, -along)
  return { along, out, far: Math.hypot(...out) }
}
/** Is somebody in it: `at` is where he stands on its floor or its wall. */
export function inGiant(at: V3): boolean {
  const { along, far } = inside(at)
  return along > 0 && along < LONG && far < radiusAt(along) + 0.3
}
/** An eye that follows somebody through it: never in its wall or behind it. At the tip it may come nearer to that, for there it goes out. */
export function keptIn(at: V3): V3 {
  const { along, out, far } = inside(at)
  const most = radiusAt(Math.min(along, LONG)) - 1 + Math.max(0, along - LONG + 4) * 0.2 + Math.max(0, along - LONG)
  return along < 0 || far < most ? at : add(at, out, most / far - 1)
}

const point = (along: number, r: number, a: number): V3 =>
  add(add(add(GIANT.o, x, along), GIANT.y, Math.cos(a) * r), z, Math.sin(a) * r)

/** Its foot stands upright, so that is where its wall begins: above further out than below. */
const plane = unit([x[0], 0, x[2]])
const [cosine, sine] = [x[0] * plane[0] + x[2] * plane[2], GIANT.y[0] * plane[0] + GIANT.y[2] * plane[2]]
function start(a: number, thick: number): number {
  const c = Math.cos(a) * sine, lean = (WIDE - THIN) / LONG
  return (-c * (WIDE + thick)) / (cosine - c * lean)
}

const lean = (WIDE - THIN) / LONG
const radial = (a: number) => add(mul(GIANT.y, Math.cos(a)), z, Math.sin(a))

/** Towards the sun of this place, as one sees it: low over the sea in the south-east, behind the cone for whoever comes in. */
export const SUN: V3 = unit([0.73, 0.32, 0.68])
/** How the cone shines from outside, for it is a lantern (lantern.ts): bright and warm where the sun comes out through its wall, brighter where it falls on it, dark below the road in it. */
function shines(along: number, a: number, white: boolean): RGB {
  const n = unit(add(radial(a), x, lean)), to = dot(n, SUN), r = radiusAt(along)
  const floor = -mix(up(WIDE, IN), up(THIN, OUT), along / LONG), under = rise(floor - 1.8, floor + 0.6, Math.cos(a) * r)
  const through = Math.max(0, -to) ** 1.7, on = Math.max(0, to)
  // The rings inside show through, a little darker.
  const rib = along % 6 < 1.4 && along > 1 && !white ? 0.86 : 1
  const hot = clamp(through * 1.15 + on * 0.8) * under, light = mix(0.3, 1.2, hot) * mix(0.5, 1, under) * rib * mix(0.92, 1.04, along / LONG)
  return white ? [light, light * mix(0.62, 0.9, hot), light * mix(0.4, 0.68, hot)] : [light, light * mix(0.2, 0.46, hot), light * mix(0.05, 0.085, hot)]
}

/** A strip of the cone. Both halves use the same sampling at the joint. */
function skin(s: Sink, a: number, b: number, thick: number, side: 1 | -1,
  paint: (along: number, up: number, angle: number) => RGB, stuff: number, around = 44, end = thick) {
  s.room(around * 6)
  for (let i = 0; i < around; i++) {
    const p = (i / around - 0.5) * Math.PI * 2, q = ((i + 1) / around - 0.5) * Math.PI * 2
    const at = (u: number, w: number) => {
      const n = unit(add(radial(w), x, lean + (thick - end) / (b - a)))
      const c = paint((a + b) / 2, Math.cos(w), w)
      const d = u === 0 ? start(w, thick) : u
      s.corner(...point(d, radiusAt(d) + (u === b ? end : thick), w), ...mul(n, side), c, stuff)
    }
    at(a, p)
    at(a, q)
    at(b, q)
    at(a, p)
    at(b, q)
    at(b, p)
  }
}

/** Its two white stripes, seen from outside: metres from its mouth. */
export const STRIPES = [[13, 20.5], [27, 33]] as const
/** How thick it is. */
export const RUBBER = 0.45

/** The first 20 m of it, which never move; what follows is tip.ts. */
export function giantOutside(s: Sink, end: number, around = 44, lit = false): void {
  const cuts = [0, ...(lit ? RIBS : []), 6.5, 13, 16.7, 20.5, 27, 33, LONG].filter((v) => v < end).concat(end).sort((p, q) => p - q)
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]]
    const white = STRIPES.some(([p, q]) => a >= p && b <= q)
    if (b - a < 0.01) continue
    if (lit) skin(s, a, b, RUBBER, 1, (d, _, w) => shines(d, w, white), STUFF.glow, around)
    else skin(s, a, b, RUBBER, 1, () => (white ? CREAM : ORANGE), STUFF.gloss, around)
  }
}
/** Where the rings inside begin and end. */
const RIBS = [6, 12, 18, 24, 30, 36].flatMap((v) => [v, v + 1.4])

/** Inside it is warm: the light comes through the rubber, most of all from above. */
export function warm(along: number, high: number, ring: boolean): RGB {
  const light = mix(0.49, 0.95, rise(-0.88, 0.9, high)) * mix(0.94, 1.02, along / LONG)
  return ring ? mul([1, 0.87, 0.73], light) : mul([1, 0.385, 0.155], light)
}
/** The same on the island, where the sun stands on its eastern side: there it comes through the wall, and falls on the other one. */
function sunny(along: number, a: number, ring: boolean): RGB {
  const n = unit(add(radial(a), x, lean)), to = dot(n, SUN), through = Math.max(0, to) ** 1.3, falls = Math.max(0, -to) ** 2
  const light = mix(0.3, 1.12, clamp(through + falls * 0.5 + 0.1)), hot = clamp(through)
  return ring ? [light, light * mix(0.72, 0.92, hot), light * mix(0.52, 0.72, hot)] : [light, light * mix(0.24, 0.5, hot), light * mix(0.06, 0.12, hot)]
}
/** A white ring every six metres. */
export function giantInside(s: Sink, end: number, around = 44, lit = false): void {
  for (let a = 0; a < end - 0.01; ) {
    const ring = a % 6 < 0.01 && a > 1
    const b = Math.min(end, ring ? a + 1.4 : a - (a % 6) + 6)
    skin(s, a, b, 0, -1, (along, high, angle) => (lit ? sunny(along, angle, ring) : warm(along, high, ring)), STUFF.glow, around)
    a = b
  }
}

/** Its black foot: a square plate with a round hole, upright at the mouth. */
export const FOOT = { half: 12.1, thick: 1.6 } as const
export function giantFoot(s: Sink, n = 48): void {
  const [h, t] = [FOOT.half, FOOT.thick]
  // Upright, not square to the cone: it stands on the hill.
  const f: Frame = { o: mouth, x: unit([x[0], 0, x[2]]), y: [0, 1, 0], z }
  const p = (along: number, a: number, r: number | null): V3 => {
    const [c, d] = [Math.cos(a), Math.sin(a)]
    // The hole is as the cone cuts it.
    if (r !== null) return add(point(start(a, 0), radiusAt(start(a, 0)), a), f.x, along)
    const k = h / Math.max(Math.abs(c), Math.abs(d))
    return add(add(add(f.o, f.x, along), f.y, c * k), z, d * k)
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2 + Math.PI / 4, ((i + 1) / n) * Math.PI * 2 + Math.PI / 4]
    for (const [along, side] of [[-t, -1], [0, 1]] as const)
      s.quad(p(along, a, WIDE), p(along, b, WIDE), p(along, b, null), p(along, a, null), mul(f.x, side), BLACK, STUFF.gloss)
    const mid = (a + b) / 2
    const edge = Math.abs(Math.cos(mid)) > Math.abs(Math.sin(mid)) ? mul(f.y, Math.sign(Math.cos(mid))) : mul(z, Math.sign(Math.sin(mid)))
    s.quad(p(-t, a, null), p(-t, b, null), p(0, b, null), p(0, a, null), edge, BLACK, STUFF.gloss)
    s.quad(p(-t, a, WIDE), p(-t, b, WIDE), p(0, b, WIDE), p(0, a, WIDE), mul(add(mul(f.y, Math.cos(mid)), z, Math.sin(mid)), -1), [0.2, 0.2, 0.28], STUFF.rubber)
  }
}

/** The ridge of the two halves of the mould, beads beside the white bands and streaks of rubber. */
function mould(s: Sink, from: number, to: number, around: number) {
  for (let a = 6; a < to; a += 6) {
    if (a < from) continue
    for (const edge of [a, a + 1.4]) {
      const lip = (u: number, h: number) => mul(warm(u, h, true), 0.86)
      skin(s, edge - 0.115, edge, 0, -1, lip, STUFF.glow, around, -0.08)
      skin(s, edge, edge + 0.09, -0.08, -1, () => CREAM, STUFF.gloss, around, 0)
    }
  }
  for (const side of [-1, 1]) {
    const seam = side * 1.22
    for (let a = Math.max(0.4, from); a < to; a += 0.8) {
      const b = Math.min(to, a + 0.8)
      // Under the rings one does not see it.
      if (a % 6 < 1.4 && a > 5) continue
      const p = (d: number, k: number) => point(d, radiusAt(d) - (k ? 0.014 : 0.068), seam + k * 0.009)
      const n = mul(radial(seam), -1)
      s.quad(p(a, -1), p(b, -1), p(b, 0), p(a, 0), n, [1, 0.63, 0.37], STUFF.glow)
      s.quad(p(a, 0), p(b, 0), p(b, 1), p(a, 1), n, [0.74, 0.33, 0.15], STUFF.gloss)
    }
    for (let i = 0; i < 20; i++) {
      const seed = 14 * i + side * 93
      const d = Math.max(2, from) + dice(seed) * (to - Math.max(2, from) - 3.7)
      const angle = side * (1.7 + dice(seed + 1) * 0.6)
      const n = mul(radial(angle), -1)
      for (let j = 0; j < 3; j++) {
        const u = d + dice(seed + j + 2) * 0.74, long = 0.28 + dice(seed + j + 5) * 2.47
        const v = angle + j * 0.014
        const p = (k: number, w: number) => point(u + long * k, radiusAt(u + long * k) - 0.025,
          v + (w + k * (dice(seed + 9) - 0.5)) / radiusAt(d))
        const c = mul(warm(d, Math.cos(v), d % 6 < 1.4), j === 1 ? 0.56 : 0.75)
        s.quad(p(0, 0), p(0.15, -0.038), p(1, 0), p(0.4, 0.023), n, c, STUFF.glow)
      }
    }
  }
}

export function mouthpiece(s: Sink, end: number, lit: boolean) {
  const far = s instanceof Distant, n = far ? 30 : 56
  giantFoot(s, far ? 32 : 56)
  giantOutside(s, end, n, lit)
  giantInside(s, end, n, lit)
  if (!far) mould(s, 0, end, n)
  // A prop takes coordinates relative to its foot.
  for (let i = 0; i < s.n; i += FLOATS) for (let k = 0; k < 3; k++) s.data[i + k] -= mouth[k]
}

/** The flexible half in its resting shape. The sole overlap is a hand's width under the rigid mouth. */
export function sleeve(s: Sink, from: number, far: boolean, lit: boolean) {
  const around = far ? 22 : 56, step = far ? 1.8 : 1.05
  const cuts = [from - 0.12, 27, 33, LONG]
  for (let d = from; d < LONG - 0.01; d += step) cuts.push(d)
  for (let edge = 24; edge < LONG; edge += 6) cuts.push(edge, edge + 1.4)
  cuts.sort((a, b) => a - b)
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], mid = (a + b) / 2
    if (b - a < 0.01) continue
    const white = mid > 27 && mid < 33
    if (lit) skin(s, a, b, RUBBER, 1, (d, _, w) => shines(d, w, white), STUFF.glow, around)
    else skin(s, a, b, RUBBER, 1, () => (white ? CREAM : ORANGE), STUFF.gloss, around)
    skin(s, a, b, 0, -1, (d, h, w) => (lit ? sunny(d, w, d % 6 < 1.4) : warm(d, h, d % 6 < 1.4)), STUFF.glow, around)
  }
  if (!far) mould(s, from, LONG, around)
  const edge = (i: number, t: number) => point(LONG, THIN + t, i / around * Math.PI * 2)
  for (let i = 0; i < around; i++)
    s.quad(edge(i, 0), edge(i, RUBBER), edge(i + 1, RUBBER), edge(i + 1, 0), x, [0.8, 0.27, 0.06], STUFF.gloss)
}
