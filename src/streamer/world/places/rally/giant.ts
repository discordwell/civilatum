import { add, cross, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { mix, rise } from '../../land/noise'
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
export const radiusAt = (along: number): number => mix(WIDE, THIN, along / LONG)
/** Half the road in it, at a point of the track between its mouth and its tip. */
export function floorAt(s: number): number {
  const u = Math.min(1, Math.max(0, (s - TUNNEL.mouth) / (TUNNEL.tip - TUNNEL.mouth)))
  const r = mix(WIDE, THIN, u)
  const h = mix(mouth[1], tip[1], u) - highAt(s)
  return Math.sqrt(Math.max(1, r * r - h * h))
}

const point = (along: number, r: number, a: number): V3 =>
  add(add(add(GIANT.o, x, along), GIANT.y, Math.cos(a) * r), z, Math.sin(a) * r)

const AROUND = 44
/** A skin of the cone from `a` to `b` metres along; `side` 1 is its outside, -1 its inside. */
function skin(s: Sink, a: number, b: number, thick: number, side: 1 | -1, paint: (along: number, up: number) => RGB, stuff: number, part: readonly [number, number] = [0, 1]) {
  const lean = (WIDE - THIN) / LONG
  s.room(AROUND * 6)
  for (let i = 0; i < AROUND; i++) {
    const [p, q] = [part[0] + ((part[1] - part[0]) * i) / AROUND, part[0] + ((part[1] - part[0]) * (i + 1)) / AROUND].map((u) => (u - 0.5) * Math.PI * 2)
    const at = (along: number, w: number) => {
      const n = unit(add(add(mul(GIANT.y, Math.cos(w)), z, Math.sin(w)), x, lean))
      const c = paint((a + b) / 2, Math.cos(w))
      s.corner(...point(along, radiusAt(along) + thick, w), ...mul(n, side), c, stuff)
    }
    for (const [along, w] of [[a, p], [a, q], [b, q], [a, p], [b, q], [b, p]] as const) at(along, w)
  }
}

/** Its two white stripes, seen from outside: metres from its mouth. */
const STRIPES = [[13, 20.5], [27, 33]] as const
const RUBBER = 0.45

export function giantOutside(s: Sink): void {
  const cuts = [0, 6.5, 13, 16.7, 20.5, 27, 33, LONG]
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]]
    const white = STRIPES.some(([p, q]) => a >= p && b <= q)
    skin(s, a, b, RUBBER, 1, () => (white ? CREAM : ORANGE), STUFF.gloss)
  }
  // The rim of the tip, where the rubber is cut.
  for (let i = 0; i < AROUND; i++) {
    const [p, q] = [(i / AROUND) * Math.PI * 2, ((i + 1) / AROUND) * Math.PI * 2]
    s.quad(point(LONG, THIN, p), point(LONG, THIN + RUBBER, p), point(LONG, THIN + RUBBER, q), point(LONG, THIN, q), x, [0.8, 0.27, 0.06], STUFF.matt)
  }
}

/** Inside it is warm: the light comes through the rubber. A white ring every six metres. */
export function giantInside(s: Sink): void {
  for (let a = 0; a < LONG - 0.01; ) {
    const ring = a % 6 < 0.01 && a > 1
    const b = Math.min(LONG, ring ? a + 1.4 : a - (a % 6) + 6)
    skin(s, a, b, 0, -1, (along, high) => {
      const light = mix(0.62, 0.98, rise(-0.9, 0.9, high)) * mix(1, 0.86, along / LONG)
      return ring ? mul([1, 0.9, 0.72], light) : mul([1, 0.42, 0.12], light)
    }, STUFF.glow)
    a = b
  }
}

/** Its black foot: a square plate with a round hole, upright at the mouth. */
export const FOOT = { half: 12.5, thick: 1.6 } as const
export function giantFoot(s: Sink): void {
  const [h, t] = [FOOT.half, FOOT.thick]
  // Upright, not square to the cone: it stands on the hill.
  const f: Frame = { o: mouth, x: unit([x[0], 0, x[2]]), y: [0, 1, 0], z }
  const p = (along: number, a: number, r: number | null): V3 => {
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const k = r ?? h / Math.max(Math.abs(c), Math.abs(d))
    return add(add(add(f.o, f.x, along), f.y, c * k), z, d * k)
  }
  const n = 48
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2 + Math.PI / 4, ((i + 1) / n) * Math.PI * 2 + Math.PI / 4]
    for (const [along, side] of [[-t, -1], [0, 1]] as const)
      s.quad(p(along, a, WIDE), p(along, b, WIDE), p(along, b, null), p(along, a, null), mul(f.x, side), BLACK, STUFF.gloss)
    const mid = (a + b) / 2
    const edge = Math.abs(Math.cos(mid)) > Math.abs(Math.sin(mid)) ? mul(f.y, Math.sign(Math.cos(mid))) : mul(z, Math.sign(Math.sin(mid)))
    s.quad(p(-t, a, null), p(-t, b, null), p(0, b, null), p(0, a, null), edge, BLACK, STUFF.gloss)
    s.quad(p(-t, a, WIDE), p(-t, b, WIDE), p(0, b, WIDE), p(0, a, WIDE), mul(add(mul(f.y, Math.cos(mid)), z, Math.sin(mid)), -1), [0.2, 0.2, 0.28], STUFF.matt)
  }
}
