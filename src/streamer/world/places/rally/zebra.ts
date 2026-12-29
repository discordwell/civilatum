import { hex, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { block, box, ink, lathe, metal } from '../../cast/paint'
import { duckling as chick, mother } from '../../cast'
import { find } from '../../isle/finds'
import { brought, type LiftMe } from '../../isle/lift'
import { clamp } from '../../land/noise'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Site, type State, type V3 } from '../../types'
import { LAP, trackAt } from './line'
import { ZEBRA } from './marks'
import { frameOf, placeOf, racersOf } from './racers'

// The zebra is the only place where the race stops. Mother stands beside it and counts. Whoever stands on it himself holds all
// five up, and beside it hangs a traffic light that has been red for as long as anybody remembers.

export const MOTHER = 'rally.mother'
/** Where she waits, on the side of the ring road: metres left of the middle of the road, and how far she goes. */
const [NEAR, FAR] = [-9.6, 9.2]
const [START, SLOW] = [ZEBRA + 1, 2.2]
const FROM = ['plate', 'trail', 'exit', 'coast', 'flips'] as const
const EVERY = 60 * 45

interface Mother { side: number; way: 1 | -1; walks: boolean; since: number; yaw: number; step: number; calls: number; n: number }
const at = (side: number): V3 => trackAt(START, side).at

export function motherStands(site: Site): void {
  const { at: [x, , z], yaw } = trackAt(START, NEAR)
  site.spot('mother', x, z, yaw)
  site.spot('duckling', x, z, yaw)
  site.actor(family)
  site.actor(light(site))
}

const family: Actor<Mother> = {
  id: MOTHER, at: at(0), wakes: 200, seen: 200,
  begin: () => ({ side: NEAR, way: 1, walks: false, since: 0, yaw: trackAt(START).yaw - Math.PI / 2, step: 0, calls: 0, n: 0 }),
  step(me, s) {
    const mine = FROM.filter((id) => brought(s, `duckling-${id}`))
    me.n = mine.length
    // Hers are drawn behind her from now on, and not where they got off.
    for (const id of mine) {
      const c = s.cast[`duckling-${id}`] as LiftMe
      c.at = [c.at[0], -500, c.at[2]]
    }
    me.calls = Math.max(0, me.calls - 1 / 40)
    const t = s.tick - me.since
    const free = (racersOf(s)?.all ?? []).every((r) => {
      const d = (ZEBRA - placeOf(r) + LAP) % LAP
      return d > 24 || r.v < 0.5
    })
    if (!me.walks && me.n && t > EVERY && free && racersOf(s)?.race.is === 'none') {
      me.walks = true
      say(s, 'quack', 2, at(me.side), 0.6)
    }
    const turnTo = (a: number) => { me.yaw += Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)) * 0.12 }
    if (!me.walks) {
      const o = at(me.side), [dx, dz] = [s.ride.at[0] - o[0], s.ride.at[2] - o[2]]
      turnTo(Math.hypot(dx, dz) < 14 ? Math.atan2(-dz, dx) : trackAt(START).yaw + (me.way > 0 ? -1 : 1) * Math.PI / 2)
      return
    }
    me.side += me.way * SLOW / 60
    me.step += SLOW / 60 / 0.9
    turnTo(trackAt(START).yaw - me.way * Math.PI / 2)
    // She waits for the last of them.
    const end = me.way > 0 ? FAR : NEAR
    if ((me.side - end) * me.way >= me.n * 1.15) Object.assign(me, { walks: false, way: -me.way, side: end, since: s.tick })
  },
  body: (me) => [{ shape: 'post', f: turned(add1(at(clamp(me.side, NEAR, FAR)), 1), me.yaw), half: [0.95, 1, 0.95], floor: 'cloth', bounce: 0.3 }],
  hit(me, _i, hard, s) { if (hard > 2) say(s, 'quack', 1, at(me.side), 0.3) },
  heard(me, s) {
    me.calls = 1
    say(s, 'quack', 2, at(me.side), 0.9)
  },
  draw(me, sink, s, shot) {
    const o = at(clamp(me.side, NEAR, FAR))
    const far = Math.hypot(o[0] - shot.at[0], o[2] - shot.at[2]) > 45 ? 1 : 0
    const look = headTo(o, me.yaw, s.ride.at, me.calls > 0 || Math.hypot(s.ride.at[0] - o[0], s.ride.at[2] - o[2]) < 9)
    // Nobody there: she counts them, from left to right, and once more.
    const t = s.tick / 60
    const counts = !me.walks && !look ? Math.sin(Math.floor((t * 1.1) % 6) * 0.5 - 1.2) * 0.8 : 0
    mother(sink, turned(o, me.yaw), { step: me.walks ? me.step : 0, look: look || counts, call: me.calls > 0.2 ? Math.abs(Math.sin(me.calls * 9)) : 0, far })
    for (let i = 1; i <= me.n; i++) {
      const behind = me.walks ? clamp(me.side - me.way * i * 1.25, NEAR - 1, FAR + 1) : me.side - me.way * (0.4 + i * 1.05)
      const c = at(behind)
      chick(sink, turned([c[0], c[1], c[2]], me.yaw), { index: i, step: me.walks ? me.step * 1.8 : 0, look: headTo(c, me.yaw, s.ride.at, me.calls > 0), call: me.calls > 0.2 ? 1 : 0, far })
    }
  },
}
const add1 = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]]
function headTo(o: V3, yaw: number, to: V3, does: boolean): number {
  if (!does) return 0
  const a = Math.atan2(o[2] - to[2], to[0] - o[0]) - yaw
  return clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.5, 1.5)
}

// ---- the light

const HAT = 'light'
const RED = hex(0xef273a), DIM = hex(0x4a3a40), GREEN = hex(0x24ef63)
/** Ticks it is green before it comes off its hook. */
const LASTS = 46
interface Light { green: number; gone: boolean }
export const LIGHT_ID = 'rally.light'
function light(site: Site): Actor<Light> {
  const foot = trackAt(ZEBRA - 5.2, -10.4)
  const y = site.land(foot.at[0], foot.at[2])
  // The arm reaches over the way to the zebra; the lamp looks at whoever comes from the ring road.
  const f = turned([foot.at[0], y, foot.at[2]], foot.yaw)
  site.draw((s) => {
    lathe(s, f, [[0, 0.34, ink], [0.3, 0.34], [0.32, 0.13], [7.2, 0.1]], metal, 8)
    box(s, within(f, turned([1.6, 7.1, 0], 0)), [1.75, 0.09, 0.09], metal)
  }, { solid: true, floor: 'metal', seen: 260 })
  const hook = within(f, turned([3.1, 6.55, 0], 0)).o
  find(site, HAT, hook[0], hook[2], { y: hook[1], abs: true, given: lightFalls })
  return {
    id: LIGHT_ID, at: hook, wakes: 160, seen: 200,
    begin: () => ({ green: 0, gone: false }),
    step(me, s) {
      if (s.found.includes(HAT)) {
        me.gone = true
        return
      }
      const m = racersOf(s)
      if (!m) return
      if (me.green) {
        me.green++
        return
      }
      const waiting = m.all.filter((r) => r.stops === 'zebra' && r.v < 0.1)
      // They honk, one after the other.
      if (waiting.length && m.held && s.tick % 50 === 0) {
        const r = waiting[(s.tick / 50) % waiting.length]
        say(s, 'honk', 2, frameOf(r).o, 0.7, r.who)
      }
      if (waiting.length === 5 && m.held > 60) {
        me.green = 1
        say(s, 'beep', 3, hook, 1)
      }
    },
    draw(me, sink, s, shot) {
      const swing = Math.sin(s.tick / 34) * 0.05
      box(sink, turned([hook[0], hook[1] + 0.35, hook[2]], f.x[1]), [0.03, 0.25, 0.03], ink)
      if (!me.gone) lamp(sink, turned([hook[0], hook[1], hook[2]], foot.yaw + Math.PI / 2, swing), me.green > 0, Math.hypot(hook[0] - shot.at[0], hook[2] - shot.at[2]) > 60)
    },
  }
}
function lamp(s: Sink, f: Frame, green: boolean, far: boolean): void {
  block(s, within(f, turned([0, -0.75, 0], 0)), [0.32, 0.95, 0.4], ink, 0.08)
  for (const [i, c] of [green ? DIM : RED, DIM, green ? GREEN : DIM].entries()) {
    const g = within(f, turned([0.33, -0.15 - i * 0.6, 0], 0, 0, -Math.PI / 2))
    lathe(s, g, [[0, 0.24], [0.06, 0.2]], c, far ? 6 : 12, c === DIM ? STUFF.gloss : STUFF.glow, 'top')
    if (!far) box(s, within(f, turned([0.42, 0.12 - i * 0.6, 0], 0)), [0.14, 0.03, 0.26], ink)
  }
}
/** Green for the first time: off it comes. */
export const lightFalls = (s: State): V3 | null => {
  const me = s.cast[LIGHT_ID] as Light | undefined
  return me && me.green > LASTS && !s.ride.air ? [s.ride.at[0], s.ride.at[1] + 8, s.ride.at[2]] : null
}
