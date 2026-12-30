import { hash } from '../../land/noise'
import { beginFall } from '../../ride'
import { say } from '../../ride/moments'
import { knock } from '../../ride/wheel'
import type { Actor, Site, State, V3, World } from '../../types'
import { TALL, type Mould } from '../../cast/figures/flamingo'
import type { Bird } from './flock'
import { MACHINE } from './mice'
import { PALM, WAY, shoreZ } from './plan'

// Two for one. They stand about on the sand. Roll one over and it flies, squeaks and sticks in the sand by its beak; and once
// he is gone there are two. Those two are four. Those four are one, 7 m high, and that one stays where it is.

const ID = 'coast.wild'
const MOST = 40
const T = { fly: 1.25, up: 9, gone: 12, pop: 0.45 }
const LARGE = 2.6
/** So far to the side one flies at least, in radians: straight ahead his helmet is in the way. */
const ASIDE = 0.3
/** Nothing round it for twelve metres. It does not move either. */
export const STUBBORN = { x: -37, z: -248, size: 0.11 } as const

interface Hit { b: number; tick: number; yaw: number; v: number }
interface Group { g: number; /** Of these there are 1, 2, 4, and then one large one. */ gen: number; pop: number; hits: Hit[] }
interface Wild { groups: Group[]; tick: number; hop: number }

interface Home { at: V3; yaw: number; size: number; mould?: Mould; seed?: number }
const inHotel = (x: number, z: number): boolean => x > 18 && x < 76 && z > -259 && z < -214

/** Half of them look ahead; of the others some have lost something, and some are asleep. */
const MOULDS: readonly Mould[] = ['up', 'up', 'stoops', 'sleeps', 'up', 'stoops', 'sleeps']

/** Where the AI has put them: anywhere, but not in each other's way. */
export function* homes(site: Pick<Site, 'land' | 'road'>): Generator<void, readonly Home[], void> {
  const out: Home[] = []
  for (let k = 0; out.length < MOST && k < 4000; k++) {
    if (k % 60 === 59) yield
    const [x, z] = [-84 + hash(k, 1, 71) * 172, -272 + hash(k, 2, 71) * 58]
    if (z < shoreZ(x) + 4 || inHotel(x, z) || Math.hypot(x - PALM.x, z - PALM.z) < 12 || Math.hypot(x - MACHINE.x + 4, z - MACHINE.z - 4) < 9 || site.road(x, z) < 4) continue
    if (Math.hypot(x - STUBBORN.x, z - STUBBORN.z) < 12 || out.some((h) => Math.hypot(h.at[0] - x, h.at[2] - z) < 7.5) || Math.abs(WAY.near(x, z).off) < 5.5) continue
    out.push({ at: [x, site.land(x, z), z], yaw: hash(k, 3, 71) * Math.PI * 2, size: 0.5 + hash(k, 4, 71) * 0.7, mould: MOULDS[Math.floor(hash(k, 5, 71) * MOULDS.length)]!, seed: k })
  }
  return out
}

/** Bird `b` of a group as it stands. */
function stood(h: Home, gen: number, b: number, land: Site['land']): Home {
  if (gen === 0) return h
  if (gen === 3) return { at: h.at, yaw: h.yaw, size: LARGE }
  const n = gen === 1 ? 2 : 4
  const a = h.yaw + Math.PI / 2 + (b / n) * Math.PI * 2
  const [x, z] = [h.at[0] + Math.cos(a) * 1.7, h.at[2] - Math.sin(a) * 1.7]
  return { ...h, at: [x, land(x, z), z], yaw: h.yaw + (b - 1) * 0.3, seed: (h.seed ?? 0) + b }
}
const manyOf = (gen: number): number => [1, 2, 4, 1][gen]!

const UPSIDE = (150 * Math.PI) / 180
/** How high over the sand the middle of each is then, at size 1: one has its beak in it, one its back, one the bend of its neck. */
const STICKS: Readonly<Record<Mould, number>> = { up: 1.14, stoops: 0.3, sleeps: 0.5 }
/** One that is on its way through the air, or sticks in the sand by its beak. */
function flying(h: Home, hit: Hit, tick: number, land: Site['land']): Bird {
  const t = (tick - hit.tick) / 60, u = Math.min(1, t / T.fly)
  const k = h.size, mid = 1.3 * k
  const [c, n] = [Math.cos(hit.yaw), -Math.sin(hit.yaw)]
  const far = hit.v * T.fly * u
  const [x, z] = [h.at[0] + c * far, h.at[2] + n * far]
  const end = land(h.at[0] + c * hit.v * T.fly, h.at[2] + n * hit.v * T.fly)
  const wobble = u < 1 ? 0 : Math.sin((t - T.fly) * 21) * 0.3 * Math.exp(-(t - T.fly) * 4)
  const tip = u * (UPSIDE + Math.PI * 2) + wobble
  const from = h.at[1] + mid, to = end + STICKS[h.mould ?? 'up'] * k
  const y = from + (to - from) * u + T.up * T.fly * 0.86 * u * (1 - u)
  // It turns about its middle.
  return { at: [x - c * Math.sin(tip) * mid, y - Math.cos(tip) * mid, z - n * Math.sin(tip) * mid], yaw: hit.yaw, size: k, tip, mould: h.mould, seed: h.seed }
}

export function wild(site: Site, places: readonly Home[]): { actor: Actor<Wild>; birds: (s: State, out: Bird[]) => void } {
  const { land } = site
  const small: V3 = [STUBBORN.x, land(STUBBORN.x, STUBBORN.z), STUBBORN.z]
  const birds = (s: State, out: Bird[]): void => {
    const me = s.cast[ID] as Wild | undefined
    out.push({ at: small, yaw: 1.2, size: STUBBORN.size })
    places.forEach((h, g) => {
      const mine = me?.groups.find((q) => q.g === g)
      const gen = mine?.gen ?? 0
      for (let b = 0; b < manyOf(gen); b++) {
        const one = stood(h, gen, b, land)
        const hit = mine?.hits.find((q) => q.b === b)
        if (hit) {
          out.push(flying(one, hit, s.tick, land))
          continue
        }
        const t = mine ? (s.tick - mine.pop) / 60 - b * 0.12 : 9
        if (t < 0) continue
        out.push({ ...one, tall: t < T.pop ? 1 - Math.cos(t * 20) * Math.exp(-t * 8) : 1 })
      }
    })
  }
  const actor: Actor<Wild> = {
    id: ID, at: [0, 0, -244], wakes: 150, seen: 1,
    begin: () => ({ groups: [], tick: 0, hop: 0 }),
    step(me, s, w: World) {
      me.tick = s.tick
      const r = s.ride
      const at = r.at
      for (const q of me.groups) {
        const h = places[q.g]!
        if (!q.hits.length || q.gen === 3 || s.tick - q.hits.at(-1)!.tick < 70 || Math.hypot(at[0] - h.at[0], at[2] - h.at[2]) < T.gone) continue
        Object.assign(q, { gen: q.gen + 1, pop: s.tick, hits: [] })
        say(s, 'pop', 2, h.at, h.size)
      }
      if (s.held || s.fall || s.rail || Math.abs(r.v) + Math.abs(r.side) < 0.6) return
      const going = Math.hypot(r.v, r.side)
      const way = Math.atan2(Math.sin(r.yaw) * r.v - Math.cos(r.yaw) * r.side, Math.cos(r.yaw) * r.v + Math.sin(r.yaw) * r.side)
      const wide = r.kind === 'car' ? 1.6 : 0.55
      if (Math.hypot(at[0] - small[0], at[2] - small[2]) < 0.75 && r.at[1] < small[1] + 0.3 && s.tick - me.hop > 40) {
        me.hop = s.tick
        say(s, 'plastic', 2, small, 0.2)
        if (r.kind === 'wheel' && r.v > 6) return beginFall(w, s, 'bonk')
        r.v *= -0.4
      }
      for (const [g, h] of places.entries()) {
        if (Math.hypot(at[0] - h.at[0], at[2] - h.at[2]) > 5) continue
        let q = me.groups.find((p) => p.g === g)
        const gen = q?.gen ?? 0
        for (let b = 0; b < manyOf(gen); b++) {
          const one = stood(h, gen, b, land)
          const [dx, dz] = [one.at[0] - at[0], one.at[2] - at[2]]
          if (q?.hits.some((p) => p.b === b) || at[1] > one.at[1] + one.size * TALL * 0.8) continue
          if (gen === 3) {
            if (Math.hypot(dx, dz) > 1.5 || s.tick - me.hop < 30) continue
            // This one stays, and he does not.
            me.hop = s.tick
            const a = Math.atan2(-dz, dx)
            const face = Math.cos(r.yaw - a) >= 0 ? 1 : -1
            r.v = -4 * face
            r.vy = 3.5
            r.air = 14
            if (r.kind === 'wheel') r.leanV += Math.sin(r.yaw - a) * 0.8
            say(s, 'boing', 3, one.at, 0.6)
            say(s, 'squeak', 2, one.at, 1, 'flamingo')
            continue
          }
          if (Math.hypot(dx, dz) > wide + 0.28 * one.size) continue
          if (!q) me.groups.push((q = { g, gen: 0, pop: -999, hits: [] }))
          const side = dx * Math.sin(way) + dz * Math.cos(way)
          q.hits.push({ b, tick: s.tick, yaw: way - side * 0.55 - Math.sign(side) * ASIDE, v: going * 1.35 + 2.5 })
          say(s, 'squeak', 3, one.at, one.size, 'flamingo')
          if (r.kind === 'wheel') knock(s, r, side > 0 ? -0.55 : 0.55, 0.95)
        }
      }
    },
    draw() {},
  }
  return { actor, birds }
}
