import { add, hex, mix3, mul, unit, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { tri } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { STUFF, type Shot, type Sink, type State } from '../../types'
import { smoke } from './smoke'

// What goes off in the sky: a rocket that climbs, and a flower of light that opens, hangs, and comes down.

/** Ticks it climbs, and burns. */
const CLIMBS = 34, BURNS = 130, JET = 80
/** As the rockets of the bundle (firework.ts), and brighter than paper: they shine. */
const COLOURS: readonly (readonly [RGB, RGB])[] = [[[2.3, 0.06, 0.2], [2.4, 1.25, 0.12]], [[0.05, 0.55, 2.6], [0.9, 1.7, 2.4]], [[2.5, 1.2, 0.05], [2.3, 0.42, 0.04]], [[0.1, 2, 0.3], [2, 1.9, 0.15]], [[1.2, 0.14, 2.5], [2.4, 0.35, 1.4]]]
const HOT: RGB = [3.4, 3, 2.2]

type Bang = NonNullable<NonNullable<State['gifts']>['bangs']>[number]
const over = (b: Bang): number => (b.way ? JET : CLIMBS + BURNS)
function add1(s: State, b: Omit<Bang, 'tick'>): void {
  const g = s.gifts!
  g.bangs = [...(g.bangs ?? []).filter((o) => s.tick - o.tick < over(o)), { ...b, tick: s.tick }].slice(-9)
}
/** One that climbs from there to `at`, or 13 m, and opens. */
export const bang = (s: State, at: V3, from?: V3, seed = (s.tick * 7) % 997): void => add1(s, { at, seed, from })
/** One rocket has pushed: sparks in its colour and smoke, from here and that way. */
export const jet = (s: State, at: V3, way: V3, seed: number): void => add1(s, { at, seed, way })

/** The tick at which one opens is a moment: it is heard, and whoever listens may do something about it. */
export function stepBangs(s: State): void {
  const g = s.gifts
  if (!g?.bangs?.length) return
  for (const b of g.bangs) if (!b.way && s.tick === b.tick + CLIMBS) say(s, 'crackers', 5, b.at, 1)
  if (g.bangs.every((b) => s.tick - b.tick > over(b))) g.bangs = undefined
}

/** Where in the picture it opens: over him, on the side where there is more sky; of half the picture's height so much above its middle and beside it, and so large. */
const SHOW = { up: 0.44, aside: 0.42, large: 0.56 }
/** Where each one is seen, and how large a metre of it is there. Beside the state: whoever looks on from somewhere else sees it there, and the rules know nothing of it. */
const seen = new WeakMap<Bang, { at: V3; k: number }>()
/** As far as one can see a flower of light hangs in the sky and goes along with whoever drives: so it stays where he who looks will see it, also when the eye turns in a loop or because he falls. It is
 * drawn half way to him, and so no wall and no roof hides it. */
function shown(s: State, b: Bang, shot: Shot): { at: V3; k: number } {
  const him = s.fall?.him.at ?? s.ride.at
  const d: V3 = [shot.aim[0] - shot.at[0], shot.aim[1] - shot.at[1], shot.aim[2] - shot.at[2]]
  const level = unit([d[0], 0, d[2]]), right: V3 = [-level[2], 0, level[0]]
  const far = Math.max(5, 0.5 * Math.hypot(him[0] - shot.at[0], him[1] + 2 - shot.at[1], him[2] - shot.at[2]))
  const beside = (him[0] - shot.at[0]) * right[0] + (him[2] - shot.at[2]) * right[2]
  // So many metres are half of the picture there; and it looks down a little.
  const high = far * Math.tan(shot.wide / 2), tilt = d[1] / (Math.hypot(d[0], d[2]) || 1)
  const at = add(add(add(shot.at, level, far), right, (beside > 0 ? -1 : 1) * SHOW.aside * Math.min(1, shot.w / shot.h) * high), [0, 1, 0], tilt * far + SHOW.up * high)
  const old = seen.get(b), k = (SHOW.large * high) / FULL
  const now = old ? { at: mix3(old.at, at, 0.25) as V3, k: old.k + (k - old.k) * 0.25 } : { at, k }
  seen.set(b, now)
  return now
}
/** Metres from its middle to its outermost spark, as large as life. */
const FULL = 8.6

const N = 96
export function drawBangs(sink: Sink, s: State, shot: Shot): void {
  for (const b of s.gifts?.bangs ?? []) {
    const age = s.tick - b.tick
    if (age > over(b)) continue
    const { at: mid, k } = b.way ? { at: b.at, k: 1 } : shown(s, b, shot)
    const r = (i: number, k: number): number => { const v = Math.sin(i * 91.7 + k * 47.3 + b.seed * 1.37) * 43758.5; return v - Math.floor(v) }
    if (b.way) {
      jets(sink, b, b.way, age / 60, r, shot)
      continue
    }
    if (age < CLIMBS) {
      // Up it goes, a tail of light behind it.
      for (let i = 0; i < 16; i++) {
        const u = Math.max(0, (age - i * 0.8) / CLIMBS)
        const e = 1 - (1 - u) ** 1.7, from = b.from ?? add(b.at, [0, -13, 0])
        const p = add(mix3(from, mid, e) as V3, [Math.sin(u * 17 + i) * 0.14, Math.sin(u * Math.PI) * 2, Math.cos(u * 14 + i) * 0.14])
        dot(sink, p, 0.5 * k * (1 - i / 17), mix3(HOT, [2.3, 0.7, 0.08], i / 16), shot)
      }
      for (let i = 0; i < 7; i++) {
        const u = (i + 1) * 0.12, e = 1 - (1 - u) ** 1.7
        if (u * CLIMBS > age) break
        const left = 1 - (age - u * CLIMBS) / (CLIMBS * 1.2)
        smoke(add(mix3(b.from ?? add(b.at, [0, -13, 0]), mid, e) as V3, [0, Math.sin(u * Math.PI) * 2, 0]), 0.35 + 0.5 * (1 - left), SMOKE, 0.5 * left, i)
      }
      continue
    }
    const t = (age - CLIMBS) / 60, u = (age - CLIMBS) / BURNS
    const [a, c] = COLOURS[b.seed % COLOURS.length]!
    const open = 1 - Math.exp(-t * 4.2)
    if (t < 0.14) dot(sink, mid, 3.4 * k * (1 - t / 0.14), HOT, shot)
    for (let i = 0; i < N; i++) {
      // Evenly to all sides, in two shells.
      const y = 1 - (2 * (i + 0.5)) / N, l = Math.sqrt(1 - y * y), g = i * 2.39996
      const far = (i % 3 ? 8.6 : 5) * (0.92 + 0.16 * r(i, 1))
      const way: V3 = [Math.cos(g) * l, y, Math.sin(g) * l]
      const at = (v: number): V3 => {
        const w = 1 - Math.exp(-v * 4.2)
        return add(add(mid, way, far * w * k), [0, -1, 0], 1.5 * v * v * k)
      }
      const p = at(t), q = at(Math.max(0, t - 0.16 - 0.16 * open))
      const dies = Math.max(0, 1 - Math.max(0, u - 0.3 - 0.4 * r(i, 2)) * 3.2)
      if (!dies) continue
      const wink = u > 0.45 ? 0.55 + 0.45 * Math.sin(s.tick * 0.9 + i) : 1
      const tint = mix3(i % 3 ? a : c, HOT, t < 0.18 ? 0.8 : 0.2 * wink)
      dot(sink, p, 0.2 * k * dies * wink, tint, shot)
      streak(sink, q, p, 0.11 * k * dies, tint, shot)
    }
  }
}
/** A spark: flat, and its face to whoever looks. */
function dot(s: Sink, o: V3, r: number, c: RGB, shot: Shot): void {
  if (r <= 0.01) return
  const [dx, dz] = [shot.at[0] - o[0], shot.at[2] - o[2]], l = Math.hypot(dx, dz) || 1
  const [x, z] = [(dz / l) * r, (-dx / l) * r], n: V3 = [dx / l, 0, dz / l]
  const p = (u: number, v: number): V3 => [o[0] + x * u, o[1] + r * v, o[2] + z * u]
  s.quad(p(-0.5, -0.9), p(0.5, -0.9), p(1, 0), p(-1, 0), n, c, STUFF.glow)
  s.quad(p(-1, 0), p(1, 0), p(0.5, 0.9), p(-0.5, 0.9), n, c, STUFF.glow)
}
function streak(s: Sink, a: V3, b: V3, r: number, c: RGB, shot: Shot): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e: V3 = [shot.at[0] - b[0], shot.at[1] - b[1], shot.at[2] - b[2]]
  const side = mul(unit([d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]), r)
  const n = unit(e)
  tri(s, a, add(b, side), add(b, side, -1), n, c, STUFF.glow)
}

/** What a rocket throws out behind: a fan of sparks that fall and bounce, and round white smoke that grows and is gone. */
function jets(s: Sink, b: Bang, way: V3, t: number, r: (i: number, k: number) => number, shot: Shot): void {
  const [a, c] = COLOURS[b.seed % COLOURS.length]!
  const side: V3 = [way[2], 0, -way[0]]
  for (let i = 0; i < 34; i++) {
    const life = 0.45 + 0.75 * r(i, 1)
    if (t > life) continue
    const [f, u, o] = [5 + 11 * r(i, 2), 1 + 6 * r(i, 3) ** 1.5, (r(i, 4) - 0.5) * 6]
    const at = (v: number): V3 => {
      const e = (1 - Math.exp(-v * 2.4)) / 2.4
      const y = u * v - 9 * v * v
      return add(add([b.at[0], b.at[1] + 0.25 + Math.max(Math.abs(y) * (y < -0.2 ? 0.35 : 1), -0.2), b.at[2]], way, f * e), side, o * e)
    }
    const k = 1 - t / life
    streak(s, at(Math.max(0, t - 0.06)), at(t), 0.05 + 0.09 * k, mix3(i % 3 ? a : c, HOT, t < 0.08 ? 0.9 : 0.25 * k), shot)
    dot(s, at(t), 0.05 + 0.05 * k, i % 4 ? c : HOT, shot)
  }
  // The nearest to him is the youngest; it billows up, drifts off behind, and one sees the road through it before it is gone.
  for (let i = 0; i < 13; i++) {
    const v = t - i * 0.014, life = 0.75 + 0.6 * r(i, 6)
    if (v < 0 || v > life) continue
    const u = v / life, e = 1 - Math.exp(-v * 3.6)
    const p = add(add(add(b.at, way, 0.3 + (0.6 + i * 0.36) * e * 1.7), side, (r(i, 7) - 0.5) * 2.2 * e), [0, 1, 0], 0.3 + 1.5 * v * (0.35 + r(i, 8)))
    // As long as the flame is there it is lit from within.
    const hot = Math.max(0, 1 - v / 0.13)
    smoke(p, (0.3 + 0.4 * r(i, 9)) * (0.55 + 1.5 * e + 0.5 * u), mix3(mix3(SMOKE, DARK, 0.75 * r(i, 10) * (1 - u)), [2.2, 1.05, 0.3], hot), Math.min(1, v * 14) * 0.95 * (1 - u) ** 1.2, i + b.seed * 13)
  }
}
const SMOKE = hex(0xe9e2da), DARK = hex(0x9a8f92)
