import { add, clamp, cross, hex, lerp, mul, smooth, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { puff } from '../../../roll/props/kit'
import { hash } from '../../land/noise'
import { say } from '../../ride'
import { delight } from '../../ride/body'
import { onLine, railOf, lineOf } from '../../ride/rails'
import { sign } from '../../signs'
import { STUFF, type Actor, type Prop, type Rail, type Site } from '../../types'
import { note as rises } from './song'

// Somebody has left the sprinkler on (sprinkler.ts), and in its spray stands a rainbow. Nobody has ever told it that one does not roll over rainbows; there is a note at its foot that says so, and that is
// all. It begins beside the road to the mountain and comes down beside the ring road. Each of its stripes is a note, one higher than the next: A and D play it. Behind him it falls to pieces, as drops,
// and grows again before whoever is on it.

export const RAINBOW = 'ring.rainbow'
export const BOW = [0xf0402e, 0xff8a1f, 0xffd42a, 0x43c258, 0x28b4d8, 0x3f6cf0, 0x9a52dc].map(hex) as readonly RGB[]
/** A stripe is so wide, a piece of it so long, all of it so thick. */
const WIDE = 0.64, PIECE = 1.6, THICK = 0.13
const HALF = (WIDE * BOW.length) / 2
/** A bow of a circle, `R` its radius and `HIGH` its top over the meadow, from west to east round MID; and with what radius its feet run out onto the ground. */
const R = 32, HIGH = 21, FOOT = 6, MID = -51.5, Z = 137, BULGE = 5
/** Half of it, from foot to foot: there it lies flat. */
const SPAN = Math.sqrt((R + FOOT) ** 2 - (FOOT + R - HIGH) ** 2)

/** Its middle line, from the road to the mountain on: where, and how much it banks. */
function middle(land: (x: number, z: number) => number): { at: V3[]; bank: number[] } {
  const at: V3[] = [], bank: number[] = [], steep = Math.atan2(SPAN, FOOT + R - HIGH)
  const [east, west] = [land(MID + SPAN, Z) + THICK, land(MID - SPAN, Z) + THICK]
  const put = (x: number, up: number): void => {
    const u = (MID + SPAN - x) / (2 * SPAN), side = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 2
    at.push([x, lerp(east, west, u) + up, Z + BULGE * side])
    bank.push(0.26 * side)
  }
  // Off the road in a quarter of a circle, and along the ground.
  const [turn, from] = [6, MID + SPAN]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * (Math.PI / 2), x = from + turn * Math.cos(a), z = Z + turn * (1 - Math.sin(a))
    at.push([x, land(x, z) + THICK, z])
    bank.push(0)
  }
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * steep; put(MID + SPAN - Math.sin(a) * FOOT, FOOT * (1 - Math.cos(a))) }
  for (let i = 1; i < 24; i++) { const a = steep * (1 - i / 12); put(MID + Math.sin(a) * R, HIGH - R + Math.cos(a) * R) }
  for (let i = 4; i >= 0; i--) { const a = (i / 4) * steep; put(MID - SPAN + Math.sin(a) * FOOT, FOOT * (1 - Math.cos(a))) }
  for (const [x, z] of [[MID - SPAN - 2.5, Z + 0.4], [MID - SPAN - 5, Z + 1.3]] as const) {
    at.push([x, land(x, z) + THICK, z])
    bank.push(0)
  }
  return { at, bank }
}

interface RainbowMe { tick: number; /** The tick at which each piece fell, 0: it is there. */ fell: number[]; /** The step he played last, and what he plays: which stripe, and when. */ step: number; stripe: number; hit: number; /** Notes in the air. */ up: { at: V3; stripe: number; tick: number }[] }
/** Ticks until a piece that has fallen grows again, and how long that takes. */
const GROWS = 300, GROWN = 26
/** Five notes to an octave: whatever he plays is a tune. */
const SCALE = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91]

/** A piece of it, along x, each stripe a little round. The sun falls on it and so does his shadow; from below it is light by itself. */
const piece: Prop = {
  id: 'ring.bow', seen: 420, plain: 60,
  draw: (s) => band(s, true), far: (s) => band(s, false),
}
function band(s: Sink, fine: boolean): void {
  const l = PIECE / 2 + 0.05, t = PIECE / 2 / R
  s.room(BOW.length * 24)
  for (const [i, c] of BOW.entries()) {
    const [a, b] = [-HALF + i * WIDE, -HALF + (i + 1) * WIDE], m = (a + b) / 2
    const put = (x: number, y: number, z: number, side: number, up: number): void => s.corner(x * l, y, z, x * t, up, side, c, up > 0 ? STUFF.cloth : STUFF.flat)
    const across: readonly (readonly [number, number, number])[] = fine ? [[a, -0.5, 0], [m, 0, 0.05], [b, 0.5, 0]] : [[a, 0, 0.02], [b, 0, 0.02]]
    for (let k = 1; k < across.length; k++) {
      const [p, q] = [across[k - 1]!, across[k]!]
      for (const [x, v] of [[-1, p], [1, p], [1, q], [-1, p], [1, q], [-1, q]] as const) put(x, v[2], v[0], v[1], 1)
    }
    for (const [x, z] of [[-1, a], [1, b], [1, a], [-1, a], [-1, b], [1, b]] as const) put(x, -THICK, z, 0, -1)
  }
  for (const [z, k] of [[-HALF, 0], [HALF, 6]] as const) s.quad([-l, -THICK, z], [l, -THICK, z], [l, 0, z], [-l, 0, z], [0, 0, Math.sign(z)], BOW[k]!, STUFF.flat)
}

export function rainbow(site: Site): void {
  const { at, bank } = middle(site.land)
  // South, on its outer side, it is higher: it bends to the right for whoever comes from the road to the mountain.
  const ups = at.map((_, i): V3 => {
    const go = unit(add(at[Math.min(i + 1, at.length - 1)]!, at[Math.max(i - 1, 0)]!, -1)), right = unit(cross(go, [0, 1, 0]))
    return unit(add(mul(unit(cross(right, go)), Math.cos(bank[i]!)), right, Math.sin(bank[i]!)))
  })
  const rail: Rail = { id: RAINBOW, kind: 'slide', points: at, ups, reach: 1.9, speed: 2, push: 10.5, wide: HALF - WIDE / 2, both: true }
  site.rail(rail)
  const line = lineOf(rail), n = Math.round(line.long / PIECE)
  const frames = Array.from({ length: n }, (_, i): Frame => {
    const { at: o, go, up } = onLine(line, ((i + 0.5) / n) * line.long)
    return { o, x: mul(go, line.long / n / PIECE), y: up, z: cross(go, up) }
  })
  const top = frames[n >> 1]!.o, data = new Float32Array(n * 12)
  /** How much of piece `i` is there, 0 to 1. */
  const there = (m: RainbowMe, i: number, tick: number): number => (m.fell[i] ? smooth((tick - m.fell[i]! - GROWS) / GROWN) : 1)

  const me: Actor<RainbowMe> = {
    id: RAINBOW, at: top, wakes: 300, seen: 420, sudden: true,
    begin: () => ({ tick: 0, fell: Array.from({ length: n }, () => 0), step: -1, stripe: 3, hit: -1e6, up: [] }),
    step(m, s, w) {
      m.tick = s.tick
      if (m.up.length) m.up = m.up.filter((u) => s.tick - u.tick < 60)
      for (let i = 0; i < n; i++) if (m.fell[i] && s.tick - m.fell[i]! > GROWS + GROWN) m.fell[i] = 0
      const on = s.rail
      if (on?.id !== RAINBOW || railOf(w, RAINBOW) !== rail) { m.step = -1; return }
      const { go } = onLine(line, on.along), way = on.back ? -1 : 1
      // Up it goes slower, and down it goes.
      on.v -= go[1] * way * 6 * 2.6 / 60
      const i = Math.floor((on.along / line.long) * n)
      // Up there one sees all of the island, and he sees that one sees him.
      if (s.ride.kind === 'wheel' && Math.abs(on.along - line.long * 0.5) < 0.1 * Math.abs(on.v)) delight(s.ride, 1)
      for (let k = 0; k < n; k++) {
        const behind = (i - k) * way
        if (behind > 2 && !m.fell[k]) m.fell[k] = s.tick
        // Before him it is there whenever he comes.
        else if (behind <= 0 && behind > -9 && m.fell[k] && s.tick - m.fell[k]! < GROWS) m.fell[k] = s.tick - GROWS
      }
      const stripe = Math.max(0, Math.min(BOW.length - 1, Math.floor((((on.aside ?? 0) * way) + HALF) / WIDE))), step = Math.floor(on.along / (Math.PI / 2))
      if (step === m.step && stripe === m.stripe) return
      if (step !== m.step || Math.abs(s.tick - m.hit) > 5) {
        // The higher he is the higher it sounds.
        const high = Math.round(((s.ride.at[1] - at[0]![1]) / HIGH) * 6), note = SCALE[Math.max(0, Math.min(SCALE.length - 1, high + stripe - 1))]!
        say(s, 'note', 1, s.ride.at, 0.8, String(note))
        m.hit = s.tick
        // Not at its feet: there the eye is so near that a note would fill the picture.
        if (on.along > 15 && on.along < line.long - 10) m.up.push({ at: [s.ride.at[0], s.ride.at[1], s.ride.at[2]], stripe, tick: s.tick })
      }
      m.step = step
      m.stripe = stripe
    },
    copies(m) {
      let k = 0
      for (let i = 0; i < n; i++) {
        const u = there(m, i, m.tick)
        if (u <= 0.01) continue
        const f = frames[i]!, d = k++ * 12
        data.set(f.o, d)
        for (let a = 0; a < 3; a++) { data[d + 3 + a] = f.x[a]! * u; data[d + 6 + a] = f.y[a]! * u; data[d + 9 + a] = f.z[a]! * u }
      }
      return [{ prop: piece, at: data, n: k }]
    },
    draw(m, sink, s, shot) {
      for (let i = 0; i < n; i++) {
        const age = m.fell[i] ? s.tick - m.fell[i]! : -1
        if (age < 0 || age > 110) continue
        // Two drops of each stripe, and they fall as rain does.
        const f = frames[i]!, floor = site.land(f.o[0], f.o[2])
        for (let k = 0; k < BOW.length * 2; k++) {
          const [a, b, c] = [hash(i, k, 71), hash(i, k, 72), hash(i, k, 73)], t = (age - a * 22) / 60, z = -HALF + ((k >> 1) + 0.25 + b * 0.5) * WIDE
          const o = add(add(f.o, f.x, (c - 0.5) * PIECE), f.z, z), y = t < 0 ? o[1] : o[1] + 1.4 * b * t - 11 * t * t
          if (y < floor + 0.1) continue
          const long = 0.17 + Math.min(0.3, Math.max(0, t) * 0.4)
          puff(sink, turned([o[0] + (a - 0.5) * 1.6 * Math.max(0, t), y, o[2] + (c - 0.5) * 1.6 * Math.max(0, t)], 0), [0.15, long, 0.15], BOW[k >> 1]!, 8, STUFF.gloss, 5)
        }
      }
      for (const u of m.up) rises(sink, { x: u.at[0], y: u.at[1] + 0.6, z: u.at[2] - 1.6 }, BOW[u.stripe]!, (s.tick - u.tick) / 60, u.tick % 7, shot)
    },
  }
  site.actor(me)
  // From the south, never before him, or left would be right: at the top the mountain stands behind him.
  site.lens({
    id: RAINBOW, at: top, half: [60, 45, 40], blend: 0.5,
    eye(s, shape, own) {
      const on = s.rail
      if (on?.id !== RAINBOW) return null
      const p = s.ride.at, way = on.back ? 1 : -1, high = clamp((p[1] - at[0]![1]) / HIGH), up = smooth(high * 1.2)
      const k = smooth((on.along - 3) / 9) * smooth((line.long - on.along - 2) / 9), room = Math.max(1, 1.55 / shape)
      const from: V3 = [p[0] - way * lerp(7.5, 1, up) * room, p[1] + lerp(4.6, 5.3, up), p[2] + lerp(8.5, 11.5, up) * room], to: V3 = [p[0] + way * lerp(3, 2.2, up), p[1] + lerp(3, 1.7, up), p[2] - 1]
      const mix = (a: V3, b: V3): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
      return { ...own, at: mix(own.at, from), aim: mix(own.aim, to), up: [0, 1, 0], wide: lerp(own.wide, 0.92, k), on: [p[0], p[1] + 1.6, p[2]] }
    },
  })
  // Whoever has written it has not tried it.
  sign(site, 'the rainbow is\nno longer solid.\nclaude', 'note', -14.8, 145.6, { yaw: -Math.PI / 2 + 0.25, high: 0.36, post: 0.9 })
  site.spot('rainbow', -11.3, 150, Math.PI / 2)
}
