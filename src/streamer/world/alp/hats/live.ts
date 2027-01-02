import type { Actor, Frame, HatMove, State, Wheel } from '../../types'
import { figure, show, type Figure } from '../../cast/craft/figure'
import { add, atIn, clamp, dice, dirIn, mul, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { scale } from '../../hats/millinery'
import { towerOf } from '../../isle/tower'
import { flake, smoke } from '../../isle/pocket/smoke'
import { soft } from '../../fx/memory'
import { lastSaid, say } from '../../ride/moments'
import { meadowOf } from '../flora/clocks'
import { goesAs, HAIRS, parachute, SEEDS, seedWay } from './flowers'
import { CAP } from './wild'

// What becomes of the hats while he wears them. It is one actor's memory, plain numbers in the state, so that a film tells it again; the hats ask for it when they are drawn (Hat.knows), and what flies off them is drawn here.

/** Something that has left a hat: where it was then, how fast, when. `n` is a number of its own. */
interface Gone { what: 'seed' | 'spore' | 'petal' | 'drop' | 'crumb'; at: V3; v: V3; tick: number; n: number }
export interface Living {
  /** How many parachutes the clock has lost, and part of the next one. */
  bald: number
  /** How wet he is, and how far the cone has shut because of it, 0 to 1. */
  damp: number; shut: number
  /** The clapper of the cow bell: how far to the side, how fast; and when it last struck. */
  swing: number; swings: number; struck: number
  /** The bluebell's tongue rings at most so often. */
  rang: number
  /** How far whoever lives in the snail's house has come out, and since when he has been left in peace. */
  out: number; calm: number
  /** The strawberry has dripped. */
  dripped: boolean
  /** Which burst clock of the meadow he took his new parachutes from. */
  took: number
  gone: Gone[]
}
const ID = 'alp.hats', MOST = 60
/** Seconds each of them is to be seen. */
const LASTS = { seed: 8, spore: 3.2, petal: 3.4, drop: 1.1, crumb: 1.2 } as const
export const livingOf = (s: State): Living | undefined => s.cast[ID] as Living | undefined

/** What every hat of the alp knows besides what those of the island do, and `own`, its own affair. */
export const knowing = (own?: (me: Living, s: State) => number) => (s: State): HatMove => {
  const me = livingOf(s), hit = lastSaid(s, 'land'), age = hit ? (s.tick - hit.tick) / 60 : 9, night = clamp(s.night ?? 0)
  return { own: me && own ? own(me, s) : 0, lands: age < 0.6 && !s.fall ? clamp(hit!.power * 1.5) * Math.exp(-age * 6) * Math.cos(age * 24) : 0, wet: me?.damp ?? 0, dark: night * night * (3 - 2 * night) }
}

/** Where a hat of the tower is, in metres of the hat's own frame, as large as it is drawn; null when he does not wear it. In a fall the tower is only his head (isle/tower.ts `towerOf`) and they fly off it: then each is about where it sat. */
function placeOf(s: State, id: string): Frame | null {
  const i = s.hats.indexOf(id)
  if (i < 0) return null
  const all = towerOf(s), last = all.at(-1)!, f = all[i] ?? { ...last, o: add(last.o, last.y, 0.32 * i) }, k = scale / (1 + 0.052 * i)
  return { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) }
}
function leaves(me: Living, g: Gone): void {
  me.gone.push(g)
  if (me.gone.length > MOST) me.gone.shift()
}
const ways = (r: Wheel): V3 => [Math.cos(r.yaw) * r.v, 0, -Math.sin(r.yaw) * r.v]

/** One parachute lets go. */
function letsGo(me: Living, s: State, f: Frame, r: Wheel, hard = 1): void {
  const n = goesAs(Math.floor(me.bald)), w = seedWay(n)
  me.bald = Math.min(SEEDS, Math.floor(me.bald) + 1)
  leaves(me, { what: 'seed', at: atIn(f, [w[0] * 0.2, 0.86 + w[1] * 0.2, w[2] * 0.2]), v: add(mul(ways(r), 0.55), dirIn(f, mul(w, 1.6 * hard))), tick: s.tick, n })
}

export const living: Actor<Living> = {
  id: ID, at: [0, 0, 0], wakes: 4000, roams: true,
  begin: () => ({ bald: 0, damp: 0, shut: 0, swing: 0, swings: 0, struck: 0, rang: 0, out: 0, calm: 0, dripped: false, took: 0, gone: [] }),
  step(me, s) {
    const r = s.ride
    while (me.gone.length && s.tick - me.gone[0]!.tick > LASTS[me.gone[0]!.what] * 60) me.gone.shift()
    if (r.kind !== 'wheel' || !s.hats.length) return
    const has = (id: string): boolean => s.hats.includes(id), at: V3 = [r.at[0], r.at[1] + 3.2, r.at[2]], v = Math.abs(r.v)
    const landed = s.moments.find((m) => m.tick === s.tick && m.kind === 'land'), squeaked = s.moments.some((m) => m.tick === s.tick && m.kind === 'squeak'), splashed = s.moments.some((m) => m.tick === s.tick && m.kind === 'splash')
    const falls = s.fall && s.fall.tick === s.tick

    // Wet at once, dry in half a minute, and sooner in the sun and the wind.
    const wet = splashed || (s.fall?.wet ?? false) ? 1 : clamp(r.wet ?? 0)
    me.damp = wet > me.damp ? me.damp + (wet - me.damp) * 0.2 : Math.max(0, me.damp - (1 + v * 0.12) / (60 * 34))
    const shut = Math.max(clamp(me.damp * 1.8), 0.85 * clamp(s.night ?? 0))
    me.shut += (shut - me.shut) * (shut > me.shut ? 0.03 : 0.006)

    if (has('clock')) {
      const f = placeOf(s, 'clock')!
      // From a trot on the wind has them, one after the other: at a good roll two or three a second, down a hill eight, so it lasts some forty seconds. Standing still he keeps all of them.
      const wind = Math.max(0, v + Math.abs(r.vy) * 0.6 - 2.2), before = Math.floor(me.bald)
      if (!s.fall && me.bald < SEEDS) {
        const more = me.bald + (wind * wind * 0.055) / 60
        if (Math.floor(more) > before) letsGo(me, s, f, r)
        else me.bald = more
      }
      if (landed && landed.power > 0.2) for (let i = 0; i < 2 + landed.power * 8 && me.bald < SEEDS; i++) letsGo(me, s, f, r, 1.6)
      if (falls) for (let i = 0; i < 26 && me.bald < SEEDS; i++) letsGo(me, s, f, r, 2.4)
      // Through a clock that stands in the meadow: what flies up there sticks, and it is whole again.
      const burst = meadowOf(s)?.bursts.at(-1)
      if (burst && burst.tick > me.took) {
        me.took = burst.tick
        me.bald = 0
      }
    }
    if (has('agaric') && ((landed && landed.power > 0.02) || falls)) {
      const f = placeOf(s, 'agaric')!, much = falls ? 1 : 0.35 + 0.65 * landed!.power
      for (let i = 0; i < 5 + 7 * much; i++) { const a = i * 2.4 + s.tick; leaves(me, { what: 'spore', at: atIn(f, [0.48 * Math.cos(a), CAP - 0.07, 0.48 * Math.sin(a)]), v: add(mul(ways(r), 0.3), [Math.cos(a) * 0.7, -0.5 - 0.4 * dice(i + s.tick), Math.sin(a) * 0.7]), tick: s.tick, n: i }) }
      say(s, 'spores', 1, at, much)
    }
    if (falls) for (const [id, n] of [['daisies', 9], ['tulip', 3]] as const) if (has(id)) {
      const f = placeOf(s, id)!
      for (let i = 0; i < n; i++) { const a = i * 2.4; leaves(me, { what: 'petal', at: atIn(f, [0.5 * Math.cos(a), 0.3, 0.5 * Math.sin(a)]), v: add(mul(ways(r), 0.5), [Math.cos(a) * 1.6, 2 + dice(i), Math.sin(a) * 1.6]), tick: s.tick, n: i + (id === 'tulip' ? 100 : 0) }) }
    }
    // Dry cheese: a few crumbs at every landing. And a cork says what a cork says.
    if (has('gruyere') && ((landed && landed.power > 0.05) || falls)) {
      const f = placeOf(s, 'gruyere')!
      for (let i = 0; i < 5; i++) { const a = i * 2.4 + s.tick; leaves(me, { what: 'crumb', at: atIn(f, [0.5 * Math.cos(a), 0.2, 0.4 * Math.sin(a)]), v: add(mul(ways(r), 0.8), [Math.cos(a) * 0.9, 1.1 + dice(a), Math.sin(a) * 0.9]), tick: s.tick, n: i }) }
    }
    if (has('cork') && squeaked) say(s, 'uncorks', 1, at, 0.6)
    // It drips once: when he has come down hard with it, or been still for a moment.
    if (has('strawberry') && !me.dripped && (landed && landed.power > 0.25)) {
      const f = placeOf(s, 'strawberry')!
      me.dripped = true
      leaves(me, { what: 'drop', at: atIn(f, [0.42, 0.2, 0.18]), v: mul(ways(r), 0.9), tick: s.tick, n: 0 })
      say(s, 'drips', 1, at, 0.6)
    }

    // The clapper hangs, and goes on when he has already come up out of the bend; where it meets the brass it rings. One hears how well one rides.
    if (has('cowbell')) {
      const push = -r.lean * 30 - (r.leanV ?? 0) * 7 + (landed ? 9 * landed.power * (s.tick % 2 ? 1 : -1) : 0)
      me.swings += (push - me.swing * 60 - me.swings * 1.5) / 60
      me.swing += me.swings / 60
      if (Math.abs(me.swing) > 1) {
        const hard = Math.abs(me.swings)
        me.swing = Math.sign(me.swing)
        if (me.swings * me.swing > 0) me.swings *= -0.42
        if (hard > 1.1 && s.tick - me.struck > 7) {
          me.struck = s.tick
          say(s, 'dingle', 1, at, clamp(hard / 7))
        }
      }
    }
    if (has('bluebell') && s.tick - me.rang > 34 && !s.fall && (Math.abs(r.leanV ?? 0) > 0.9 || (landed && landed.power > 0.1) || squeaked)) {
      me.rang = s.tick
      say(s, 'tinkles', 1, at, 0.35 + 0.4 * dice(s.tick))
    }
    if (has('peapod') && squeaked) say(s, 'peas', 1, at, 0.6)

    // Nobody lives there. When it has been calm for a while, also as he rolls, somebody looks out of it; and at the first jolt nobody lives there. (He had come only when the wheel stood: nobody ever saw him, and his house was a lump.)
    if (has('snail')) {
      me.calm = !s.fall && !squeaked && !landed && Math.abs(r.leanV ?? 0) < 1.6 && (r.air ?? 0) === 0 ? me.calm + 1 : 0
      me.out += (me.calm > 70 ? 1 : 0) - me.out > 0 ? 0.014 : -0.09
      me.out = clamp(me.out)
    }
    // Nothing sits still on spines.
    const spines = s.hats.indexOf('husk')
    if (spines >= 0 && spines < s.hats.length - 1 && !s.fall && s.swayV[spines + 1] && v > 0.5) {
      const kick = s.swayV[spines + 1]!, k = 0.05 + 0.02 * Math.min(8, v)
      kick[0] += (dice(s.tick) - 0.5) * k * 2
      kick[1] += (dice(s.tick + 0.5) - 0.5) * k * 2
    }
  },
  draw(me, sink, s) {
    for (const g of me.gone) {
      const t = (s.tick - g.tick) / 60, u = t / LASTS[g.what]
      if (t < 0 || u >= 1) continue
      if (g.what === 'seed') {
        // Off, held by the air at once, then up and away with the wind, each at its own pace (as those of the meadow: draw/alp/fluff.ts).
        const [a, b, c, d] = [dice(g.n + 0.1), dice(g.n + 7.3), dice(g.n + 13.9), dice(g.n + 21.7)], soon = 1 - Math.exp(-t * 1.7), up = (0.45 + 1.1 * c) * (t - 1.1 * (1 - Math.exp(-t / 1.1))), wind = (0.8 + 1.1 * d) * (t - 1.5 * (1 - Math.exp(-t / 1.5))), sways = Math.min(1, t / 1.6)
        const o: V3 = [g.at[0] + g.v[0] * soon * 0.6 + 0.84 * wind + sways * 0.34 * Math.sin(t * (0.8 + a) + b * 6), g.at[1] + g.v[1] * soon * 0.5 + up + sways * 0.14 * Math.sin(t * 1.9 + a * 6), g.at[2] + g.v[2] * soon * 0.6 + 0.54 * wind + sways * 0.34 * Math.cos(t * (0.7 + b) + a * 6)]
        const w = seedWay(g.n), down = Math.min(1, t * 1.4), k = scale * 1.2 * Math.min(1, (1 - u) * 5), f = turned(o, a * 6 + t * (b - 0.5), (1 - down) * Math.acos(clamp(w[1], -1, 1)) + 0.3 * Math.sin(t * 1.3 + c * 6), 0.3 * Math.sin(t * 1.1 + d * 6))
        show(sink, SEED, { seed: { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) } })
      } else if (g.what === 'spore') {
        const soon = 1 - Math.exp(-t * 2.2), a = dice(g.n + g.tick)
        smoke([g.at[0] + g.v[0] * soon * 0.7 + 0.5 * t * 0.5, g.at[1] + g.v[1] * soon * 0.5 + 0.09 * t, g.at[2] + g.v[2] * soon * 0.7 + 0.3 * t * 0.5], 0.06 + 0.2 * soon + 0.08 * t, SPORES, 0.3 * (1 - u) ** 1.6 * Math.min(1, t * 12), a * 9)
      } else if (g.what === 'petal') {
        const soon = 1 - Math.exp(-t * 1.6), red = g.n >= 100, spin = t * (5 + 3 * dice(g.n)), o: V3 = [g.at[0] + g.v[0] * soon * 0.8 + 0.25 * Math.sin(t * 3 + g.n), g.at[1] + g.v[1] * soon * 0.6 - 1.5 * t * t * 0.35 - 0.5 * t, g.at[2] + g.v[2] * soon * 0.8 + 0.25 * Math.cos(t * 2.6 + g.n)], f = turned([0, 0, 0], spin, spin * 0.7, spin * 0.4)
        flake(o, mul(f.x, red ? 0.3 : 0.12), red ? 0.17 : 0.035, spin, red ? RED : WHITE, Math.min(1, (1 - u) * 4))
      } else if (g.what === 'crumb') {
        const o: V3 = [g.at[0] + g.v[0] * t, g.at[1] + g.v[1] * t - 5.2 * t * t, g.at[2] + g.v[2] * t], k = 0.03 + 0.025 * dice(g.n + g.tick)
        flake(o, [k, k * 0.5, 0], k, t * 3 + g.n, CRUMB)
      } else {
        const o: V3 = [g.at[0] + g.v[0] * t, g.at[1] - 0.15 * Math.min(1, t * 5) - 4.6 * Math.max(0, t - 0.2) ** 2, g.at[2] + g.v[2] * t]
        soft({ at: o, size: 0.045, tint: JUICE, thick: 1, odd: 0, way: [0, 0.05 + 0.05 * Math.min(1, t * 2), 0] })
      }
    }
  },
}
const SPORES: V3 = [0.93, 0.9, 0.78], WHITE: V3 = [0.95, 0.94, 0.91], RED: V3 = [0.68, 0.17, 0.12], JUICE: V3 = [0.6, 0.03, 0.05], CRUMB: V3 = [0.93, 0.87, 0.7]
/** One parachute by itself, its seed below. */
const one = parachute([0, 1, 0], [0, -0.2, 0], HAIRS + 3, 5)
const SEED: Figure<'seed', 'silk' | 'brown'> = figure({
  id: 'alp parachute', cell: 0.05, reach: 0.5, easy: 1, bones: { seed: [0, 0, 0] }, paints: { silk: 0xf3f0e6, brown: 0x7a5a34 },
  skins: [{ stuff: 'fluff', paint: 'brown', line: one.seed }, { stuff: 'fluff', paint: 'silk', line: one.thread }, { stuff: 'fluff', paint: 'silk', folds: { faces: one.hairs } }],
})
