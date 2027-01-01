import { cross, dice, dirIn, hex, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { T } from '../../roll/tuning'
import { wrap } from '../ride/tuning'
import { STUFF, type State, type Style, type Wheel, type World } from '../types'
import { flake, splash } from '../isle/pocket/smoke'
import { throwsOn, warmOf } from './alp'
import { strings } from './alp/strings'
import { edgeAt, gives, stays } from './gives'
import { crumbs } from './landing'
import { PRINTS, stepFx, type Piece } from './memory'
import { print } from './print'

/** On the plan, what he leaves in the ground. */
const GREY: readonly [RGB, RGB] = [[0.4, 0.4, 0.43], [0.8, 0.8, 0.82]]

// The solid pieces, as small as they are: a few triangles each, through the sink like everything else that moves. The soft ones are painted
// by draw/puffs.ts.

/** What crumbles, cheese or stone or earth: a ball of twelve corners and twenty faces, each corner in or out a little, so that it is a lump and has none one could count. Of fewer it was a pyramid, and beside his felt and his
 * wax those looked like somebody else's (an art director, 2026-12-31). */
const LUMP: readonly V3[] = (() => {
  const g = 1.618, k = [0.98, 0.8, 0.9, 1.04, 0.76, 0.94, 0.84, 1, 0.9, 0.78, 1.02, 0.88]
  return [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(([x, y, z], i): V3 => { const l = (0.9 * k[i]!) / Math.hypot(x!, y!, z!); return [x! * l, y! * l, z! * l] })
})()
const SIDES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const
/** A chip of card or wood is flat. */
const FLAT: V3 = [1.15, 0.36, 0.7]
function lump(m: Sink, p: Piece, size: number, tint: RGB): void {
  const f = turned(p.at, p.turn, p.turn * 0.7, p.turn * 1.3), chip = p.kind === 'chip'
  // Every third crumb of the cheese has half a hole in it: one corner is pressed in, and it is dark down there.
  const holed = p.kind === 'crumb' && dice(p.born + p.size * 977) < 0.34
  const at = LUMP.map((q, i): readonly [V3, V3] => {
    const k = holed && !i ? 0.12 : 1, d = dirIn(f, chip ? [q[0] * FLAT[0], q[1] * FLAT[1], q[2] * FLAT[2]] : [q[0] * k, q[1] * k, q[2] * k])
    // So small it lets the light through, like felt: none of its sides is black.
    return [[p.at[0] + d[0] * size, p.at[1] + d[1] * size, p.at[2] + d[2] * size], unit([d[0] * 0.7, d[1] * 0.7 + 0.9, d[2] * 0.7])]
  })
  const deep: RGB = [tint[0] * 0.62, tint[1] * 0.42, tint[2] * 0.3]
  m.room(SIDES.length * 3)
  for (const face of SIDES) for (const i of face) { const [q, n] = at[i]!; m.corner(q[0], q[1], q[2], n[0], n[1], n[2], holed && !i ? deep : tint, STUFF.cloth) }
}
/** A leaf of grass, torn off: it turns as it falls, and the light comes through it. */
function blade(p: Piece, size: number, tint: RGB): void {
  const f: Frame = p.lies ? turned(p.at, p.turn) : turned(p.at, p.turn, p.turn * 0.9, p.turn * 0.6), k = size * 1.05
  flake(p.at, [f.x[0] * k, f.x[1] * k, f.x[2] * k], size * 0.17, p.lies ? 0.25 : p.turn * 0.35, tint)
}
/** Drawn out along the way it flies: a spark, a drop. */
function streak(m: Sink, p: Piece, size: number, tint: RGB, stuff: number, long: number): void {
  const x = unit(p.v), z = unit(cross(x, [0.02, 1, 0.01])), y = cross(z, x), l = size * (1 + Math.hypot(...p.v) * long)
  const at = (i: number, j: number, k: number): V3 => [0, 1, 2].map((a) => p.at[a]! + x[a]! * i * l + y[a]! * j * size + z[a]! * k * size) as unknown as V3
  const [head, tail, ring] = [at(0.6, 0, 0), at(-1, 0, 0), [at(0.1, 0.5, 0), at(0.1, 0, 0.5), at(0.1, -0.5, 0), at(0.1, 0, -0.5)]]
  for (let i = 0; i < 4; i++) {
    const [a, b] = [ring[i]!, ring[(i + 1) % 4]!]
    const n = unit([a[0] + b[0] - 2 * p.at[0], a[1] + b[1] - 2 * p.at[1], a[2] + b[2] - 2 * p.at[2]])
    for (const q of [head, b, a, tail, a, b]) m.corner(q[0], q[1], q[2], n[0], n[1], n[2], tint, stuff)
  }
}

const YELLOW = hex(0xffbe2a)
/** Radians of the tread from one thread to the next; and how far round it pulls one before that gives, at least. */
const EVERY = 0.11, GIVES_AT = 0.95
const PARTS = [0, 0.12, 0.35, 0.65, 0.88, 1]
/** Warm, it hangs on to the ground: threads from the tread down to the smear, long and thin, until they give. Each belongs to its own place on the tread. */
function threads(m: Sink, s: State, r: Wheel, warm: number): void {
  const way = Math.sign(r.v) || 1, R = r.radius, [c0, n0] = [Math.cos(r.lean), Math.sin(r.lean)]
  const x: V3 = unit([Math.cos(r.yaw), 0, -Math.sin(r.yaw)]), up = r.up
  const right = unit(cross(x, up)), ahead = cross(up, right)
  const mixed = (a: V3, k: number, b: V3, l: number): V3 => [a[0] * k + b[0] * l, a[1] * k + b[1] * l, a[2] * k + b[2] * l]
  // As he is drawn: his middle over where he touches the ground, and the low edge of the tread on it.
  const y = mixed(up, c0, right, n0), z = mixed(right, c0, up, -n0), hub = R * (c0 + Math.abs(n0) * 0.45)
  const low = Math.min(1, Math.abs(r.lean) * 3), side = Math.sign(r.lean) * 0.4, line = edgeAt(r)
  const first = Math.floor((r.turn * way) / EVERY)
  m.room(15 * 90)
  for (let i = first; i > first - 15; i--) {
    const back = r.turn * way - i * EVERY, most = (GIVES_AT + 0.6 * dice(i * 3 + 1)) * (0.55 + 0.45 * warm)
    if (back < 0.03 || back > most || (!r.whole && Math.abs(wrap(i * EVERY)) < T.wedge)) continue
    const u = back / most, odd = (dice(i * 3 + 2) - 0.5) * 0.6, lat = odd + (side - odd) * low * 0.85
    const [c, n, out] = [Math.cos(back) * R, Math.sin(back) * R * way, back * R * way]
    const from = [0, 1, 2].map((k) => r.at[k]! + up[k]! * hub - y[k]! * c - ahead[k]! * n + z[k]! * lat) as unknown as V3
    const across = line + odd * (0.8 - 0.5 * low)
    const to = [0, 1, 2].map((k) => r.at[k]! + right[k]! * across - ahead[k]! * out + up[k]! * 0.03) as unknown as V3
    const thick = 0.075 * (0.55 + 0.9 * dice(i * 3)) * (0.4 + 0.6 * warm)
    // Thick where it hangs on, thin in the middle, and it sags.
    const at = PARTS.map((t): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 0.7 * u * t * (1 - t) * Math.min(1, back), from[2] + (to[2] - from[2]) * t])
    const wide = PARTS.map((t) => thick * (0.95 - 0.75 * u + (2 * t - 1) ** 4 * 0.6))
    for (let k = 0; k < PARTS.length - 1; k++) for (let j = 0; j < 3; j++) {
      const on = (a: number, b: number): readonly [V3, V3] => {
        const angle = (b * Math.PI * 2) / 3, d = mixed(right, Math.cos(angle), ahead, Math.sin(angle))
        return [[at[a]![0] + d[0] * wide[a]!, at[a]![1] + d[1] * wide[a]!, at[a]![2] + d[2] * wide[a]!], d]
      }
      const [A, B, C, D] = [on(k, j), on(k, j + 1), on(k + 1, j + 1), on(k + 1, j)]
      for (const [q, d] of [A, B, C, A, C, D]) m.corner(q[0], q[1], q[2], d[0], d[1], d[2], YELLOW, STUFF.gloss)
    }
  }
}

/** Moves on all that flies and lies about because of him, and writes the solid part of it. */
export function fx(m: Sink, s: State, w: World, eye: V3, style?: Style): void {
  if (s.ride.kind !== 'wheel') return
  const alp = style === 'alp', all = stepFx(w, s, alp ? stays : gives)
  if (alp) throwsOn(w, s)
  // On the plan there are no colours yet, and at home on the first computer no crumbs.
  if (style === '1985' || s.style === '1985') return
  const grey = style === 'grey' || s.style === 'grey'
  const warm = alp ? warmOf(s) : all.warm
  if (warm > 0.12 && !s.fall && !s.held && !s.rail && !s.ride.air && !s.bugs.includes('cubeWheel')) (alp ? strings : threads)(m, s, s.ride, warm)
  if (all.now?.lands) crumbs(m, all.now.lands, all.now.much, eye)
  for (const p of all.prints) {
    const age = s.tick - p.tick
    print(m, p.at, p.n, p.yaw, Math.min(1, (age + 2) / 5) * Math.min(1, (PRINTS * 60 - age) / 60), { hats: p.hats, deep: grey ? GREY[0] : p.deep, rim: grey ? GREY[1] : p.rim, torn: p.torn, size: 0.84, stuff: p.torn ? STUFF.card : STUFF.matt })
  }
  m.room(all.pieces.length * 24)
  for (const p of all.pieces) {
    const left = p.life - (s.tick - p.born)
    // Right before the lens it would be a splinter as large as he is.
    const size = p.size * Math.min(1, left / 16, (Math.hypot(p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]) - 1.8) / 2)
    if (size <= 0) continue
    const k = (p.tint[0] + p.tint[1] + p.tint[2]) / 3
    const tint: RGB = grey ? [k * 0.4 + 0.5, k * 0.4 + 0.5, k * 0.4 + 0.52] : p.tint
    if (p.kind === 'blade') blade(p, size, tint)
    else if (p.kind === 'spark') streak(m, p, size * 0.7, tint, STUFF.glow, 0.5)
    else if (p.kind === 'melt') p.lies ? lump(m, p, size * 0.8, tint) : streak(m, p, size, tint, STUFF.gloss, 0.07)
    else if (p.kind === 'drop') splash(p.at, p.v, size * 1.5, 0.62, p.turn * 97)
    else lump(m, p, size, tint)
  }
}
