import { hex, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { block, box, ink, lathe, metal, white } from '../../cast/paint'
import { duckling as chick, mother } from '../../cast'
import { lives, wobble } from '../../cast/craft/alive'
import { thrownUp } from '../../isle/feasts'
import { confetti, find, rays } from '../../isle/finds'
import { outNow } from '../../isle/home/out'
import { youngOf } from '../../isle/home/bib'
import { brought, FEAST, feastOf, type LiftMe } from '../../isle/lift'
import { rides } from '../../isle/pile'
import { clamp, rise } from '../../land/noise'
import { say } from '../../ride/moments'
import { knock } from '../../ride/wheel'
import { STUFF, type Actor, type Lens, type Shot, type Site, type State, type V3 } from '../../types'
import { LAP, trackAt, trackNear } from './line'
import { ZEBRA } from './marks'
import { frameOf, placeOf, racersOf, type Racer } from './racers'

// The zebra is the only place where the race stops. Mother stands beside it and counts. Whoever stands on it himself holds all
// five up, and beside it hangs a traffic light that has been red for as long as anybody remembers.

export const MOTHER = 'rally.mother'
/** Where she waits, on the side of the ring road: metres left of the middle of the road, and how far she goes. */
const [NEAR, FAR] = [-9.6, 9.2]
const [START, SLOW] = [ZEBRA + 1, 2.2]
const FROM = ['plate', 'trail', 'exit', 'coast', 'flips'] as const
const EVERY = 60 * 45, CALLS = 60 * 7

interface Mother { side: number; way: 1 | -1; walks: boolean; since: number; yaw: number; step: number; calls: number; n: number; /** The tick at which somebody last ran into her, and how hard. */ hurt: number; hard: number }
/** She waits a little beside the way that comes in there, and walks round onto the crossing. */
const ASIDE = 3.4
const at = (side: number): V3 => trackAt(START + ASIDE * rise(NEAR + 4, NEAR, side), side).at

export function motherStands(site: Site): void {
  const [x, , z] = at(NEAR), { yaw } = trackAt(START)
  site.spot('mother', x, z, yaw)
  site.spot('duckling', x, z, yaw)
  site.actor(family)
  site.actor(light(site))
}

const family: Actor<Mother> = {
  id: MOTHER, at: at(0), wakes: 200, seen: 200,
  begin: () => ({ side: NEAR, way: 1, walks: false, since: 0, yaw: trackAt(START).yaw - Math.PI / 2, step: 0, calls: 0, n: 0, hurt: -1e6, hard: 0 }),
  step(me, s) {
    const mine = FROM.filter((id) => brought(s, `duckling-${id}`))
    me.n = 0
    // Whoever has just come she throws up into the air for joy; and from then on he is drawn behind her, and not where he got off.
    for (const id of mine) {
      const c = s.cast[`duckling-${id}`] as LiftMe, t = feastOf(c, s)
      if (t === null) {
        me.n++
        c.at = [c.at[0], -500, c.at[2]]
        continue
      }
      const o = at(me.side), { up, turn, n, home } = thrownUp(t), row = rowAt(me, mine.length), was = thrownUp(Math.max(0, t - 1 / 60)).n
      if (t < 1 / 60) c.from = c.at
      // From where he has landed onto her head, up and down, and to his place.
      const k = clamp(t / 0.16), head: V3 = [o[0], o[1] + 1.95 + up, o[2]], on: V3 = [c.from[0] + (head[0] - c.from[0]) * k, c.from[1] + (head[1] - c.from[1]) * k, c.from[2] + (head[2] - c.from[2]) * k]
      c.at = home ? [on[0] + (row[0] - on[0]) * home, on[1] + (row[1] - on[1]) * home + 1.2 * 4 * home * (1 - home), on[2] + (row[2] - on[2]) * home] : on
      c.yaw = home ? me.yaw : me.yaw + turn
      c.v = [0, 0, 0]
      c.own = { ...(c.own as object | undefined), joy: home > 0.95 ? 0 : 1 }
      if (n !== was || t < 1 / 60) {
        me.calls = 1
        say(s, 'ducklingUp', n ? 2 : 4, c.at, 0.5 + n * 0.15, id)
      }
      if (mine.length === FROM.length && t < 1 / 60) say(s, 'party', 5, o, 1, 'ducklings')
    }
    me.calls = Math.max(0, me.calls - 1 / 40)
    // One of hers is on its way: she calls, and he hears from which side; and it answers.
    if (s.tick % CALLS === 0 && !s.fall && FROM.some((id) => rides(s, `duckling-${id}`))) {
      const o = at(me.side), [dx, dz] = [o[0] - s.ride.at[0], o[2] - s.ride.at[2]], far = Math.hypot(dx, dz), k = Math.min(1, 20 / far)
      me.calls = 1
      if (far > 12) say(s, 'quack', 2, [s.ride.at[0] + dx * k, s.ride.at[1] + 2, s.ride.at[2] + dz * k], 0.9, 'mother')
    }
    const t = s.tick - me.since
    const free = (racersOf(s)?.all ?? []).every((r) => {
      const d = (ZEBRA - placeOf(r) + LAP) % LAP
      return d > 24 || r.v < 0.5
    })
    if (!me.walks && me.n && me.n === mine.length && t > EVERY && free && racersOf(s)?.race.is === 'none') {
      me.walks = true
      say(s, 'quack', 2, at(me.side), 0.6)
    }
    const turnTo = (a: number) => { me.yaw += Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)) * 0.12 }
    if (!me.walks) {
      const o = at(me.side), [dx, dz] = [s.ride.at[0] - o[0], s.ride.at[2] - o[2]]
      // For the picture of it she turns past him to whoever looks at the two of them (isle/halt.ts).
      turnTo(newest(s)?.looks ?? (Math.hypot(dx, dz) < 14 ? Math.atan2(-dz, dx) : trackAt(START).yaw + (me.way > 0 ? -1 : 1) * Math.PI / 2))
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
  hit(me, _i, hard, s) {
    if (hard <= 2 || s.tick - me.hurt < 20) return
    Object.assign(me, { hurt: s.tick, hard: clamp(hard / 8) })
    say(s, 'quack', 1, at(me.side), 0.3)
  },
  heard(me, s) {
    me.calls = 1
    say(s, 'quack', 2, at(me.side), 0.9)
  },
  draw(me, sink, s, shot) {
    // In the evening she and hers are at the long table.
    if (outNow(s, `duckling-${FROM.find((id) => brought(s, `duckling-${id}`))}`)) return
    const o = at(clamp(me.side, NEAR, FAR))
    const poses = newest(s)?.looks !== undefined, look = poses ? 0 : headTo(o, me.yaw, s.ride.at, me.calls > 0 || Math.hypot(s.ride.at[0] - o[0], s.ride.at[2] - o[2]) < 9)
    // Nobody there: she counts them, from left to right, and once more.
    const t = s.tick / 60
    const counts = !me.walks && !look && !poses ? Math.sin(Math.floor((t * 1.1) % 6) * 0.5 - 1.2) * 0.8 : 0
    mother(sink, turned(o, me.yaw), { step: me.walks ? me.step : 0, look: look || counts, call: me.calls > 0.2 ? Math.abs(Math.sin(me.calls * 9)) : 0, live: poses ? { ...lives(s, me, 0), him: null } : lives(s, me, 0), squash: wobble((s.tick - me.hurt) / 60, me.hard) })
    // How many she has again.
    const mine = FROM.filter((id) => brought(s, `duckling-${id}`)), last = mine.reduce((most, id) => { const c = s.cast[`duckling-${id}`] as LiftMe, t = feastOf(c, s); return t !== null && t < most ? t : most }, FEAST)
    if (last < FEAST) {
      if (last > 1.45) confetti(sink, [o[0], o[1] + 2.4, o[2]], (last - 1.45) / 1.6, mine.length, mine.length === FROM.length ? 110 : 34)
    }
    // Beside his place on the grid, or behind him all the way round (isle/home/race.ts).
    if (youngOf(s)?.on) return
    for (let i = 1; i <= me.n; i++) {
      const c = rowAt(me, i)
      chick(sink, turned([c[0], c[1], c[2]], me.yaw), { index: i, step: me.walks ? me.step * 1.8 : 0, look: headTo(c, me.yaw, s.ride.at, me.calls > 0), call: me.calls > 0.2 ? 1 : 0, live: lives(s, me, i) })
    }
  },
}
/** Whoever has just come. */
const newest = (s: State): LiftMe | undefined => FROM.map((id) => s.cast[`duckling-${id}`] as LiftMe | undefined).find((c) => c && feastOf(c, s) !== null)
/** Where the `i`th of hers stands, or walks. */
const rowAt = (me: Mother, i: number): V3 => at(me.walks ? clamp(me.side - me.way * i * 1.25, NEAR - 1, FAR + 1) : me.side - me.way * (0.4 + i * 1.05))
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
const LASTS = 80
/** Its pole: so high that the eye behind somebody who comes in goes through below the lamp. */
const HIGH = 9.1
/** Ticks between two honks, and how long one sees one. */
const HONKS = 50, LOUD = 22
/** Ticks he has to stand there before the eye goes round to the side; whoever only rolls across keeps his own. */
const STANDS = 45
/** `stood`: for how many ticks he has stood on it, this time. */
interface Light { green: number; gone: boolean; stood: number; honk: { tick: number; by: number } | null }
export const LIGHT_ID = 'rally.light'
const waitingOf = (s: State): Racer[] => racersOf(s)?.all.filter((r) => r.stops === 'zebra' && r.v < 0.1) ?? []

/** From the side of the ring road one sees all of it: him, the queue one behind the other, and the light. */
export const atZebra: Lens = {
  id: 'rally.zebra', at: at(0), half: [13, 6, 13], blend: 1.2,
  eye(s) {
    const m = racersOf(s), p = s.ride.at
    // Only while he stands there: whoever rolls on has his eye behind him, for a fork is before him.
    if (!m?.held || Math.abs(s.ride.v) > 1.7 || ((s.cast[LIGHT_ID] as Light | undefined)?.stood ?? 0) < STANDS || s.ride.kind !== 'wheel' || s.fall || !waitingOf(s).length) return null
    const { side } = trackNear(p[0], p[2], p[1])
    const from = trackAt(ZEBRA + 7, side * 0.25 - 13).at, to = trackAt(ZEBRA - 5.3, side * 0.25 - 4.4).at
    return { at: [from[0], from[1] + 5.4, from[2]], aim: [to[0], to[1] + 5.7, to[2]], up: [0, 1, 0], wide: 0.92, on: [p[0], p[1] + 1.9, p[2]] }
  },
}

/** Whoever honks at him makes him jump: he trots on a little, and has to come back if he wants to go on standing there. */
function startled(s: State, by: Racer, many: number): void {
  if (s.ride.kind !== 'wheel' || s.fall) return
  const r = s.ride, from = frameOf(by).x
  // Only who stands there: whoever rolled across was braked to a walk by it.
  if (Math.abs(r.v) > 3.4) return
  r.v = clamp(r.v + 1 + 0.22 * many, -3, 3.4)
  knock(s, r, 0.34 * (from[0] * Math.sin(r.yaw) + from[2] * Math.cos(r.yaw)))
}
function light(site: Site): Actor<Light> {
  const foot = trackAt(ZEBRA - 5.2, -10.4)
  const y = site.land(foot.at[0], foot.at[2])
  // The arm reaches over the way to the zebra; the lamp looks at whoever comes from the ring road.
  const f = turned([foot.at[0], y, foot.at[2]], foot.yaw)
  site.draw((s) => {
    lathe(s, f, [[0, 0.34, ink], [0.3, 0.34], [0.32, 0.14], [HIGH, 0.1]], metal, 8)
    box(s, within(f, turned([1.6, HIGH - 0.1, 0], 0)), [1.75, 0.09, 0.09], metal)
  }, { solid: true, floor: 'metal', seen: 260 })
  const hook = within(f, turned([3.1, HIGH - 0.65, 0], 0)).o
  find(site, HAT, hook[0], hook[2], { y: hook[1], abs: true, large: LAMP, given: (s) => (lightFalls(s) ? add1(hook, -0.75 * LAMP) : null) })
  site.lens(atZebra)
  return {
    id: LIGHT_ID, at: hook, wakes: 160, seen: 200,
    begin: () => ({ green: 0, gone: false, stood: 0, honk: null }),
    step(me, s) {
      me.gone = s.found.includes(HAT)
      const m = racersOf(s)
      if (!m) return
      me.stood = !m.held ? 0 : Math.abs(s.ride.v) < 0.9 ? me.stood + 1 : me.stood
      if (me.green && !me.gone) {
        me.green++
        return
      }
      const waiting = waitingOf(s)
      // They honk, one after the other.
      if (waiting.length && m.held && s.tick % HONKS === 0) {
        const r = waiting[(s.tick / HONKS) % waiting.length]
        me.honk = { tick: s.tick, by: m.all.indexOf(r) }
        say(s, 'honk', 2, frameOf(r).o, 0.7, r.who)
        startled(s, r, waiting.length)
      }
      if (me.gone) return
      if (waiting.length === 5 && m.held > 60) {
        me.green = 1
        say(s, 'beep', 3, hook, 1)
      }
    },
    draw(me, sink, s, shot) {
      // Green: it cannot believe it itself.
      const swing = Math.sin(s.tick / 34) * 0.05 + (me.green ? Math.sin(me.green * 0.9) * 0.16 * Math.min(1, me.green / LASTS) : 0)
      box(sink, turned([hook[0], hook[1] + 0.35, hook[2]], f.x[1]), [0.03, 0.25, 0.03], ink)
      if (!me.gone) lamp(sink, turned([hook[0], hook[1], hook[2]], foot.yaw + Math.PI / 2, swing), me.green > 0, Math.hypot(hook[0] - shot.at[0], hook[2] - shot.at[2]) > 60)
      if (me.green && me.green < LASTS) rays(sink, add1(hook, -1.35 * LAMP), shot, me.green / LASTS, s.tick / 60, 3)
      const by = me.honk && s.tick - me.honk.tick < LOUD ? racersOf(s)?.all[me.honk.by] : null
      if (by) loud(sink, by, (s.tick - me.honk!.tick) / LOUD, shot)
    },
  }
}
/** So many times as large as the hat it will be. */
const LAMP = 1.4
/** It looks two ways: at whoever comes from the ring road, and at whoever stands on the zebra. */
function lamp(s: Sink, f: Frame, green: boolean, far: boolean): void {
  const k = LAMP
  block(s, within(f, turned([0, -0.75 * k, 0], 0)), [0.4 * k, 0.95 * k, 0.4 * k], ink, 0.08)
  for (const way of [0, -Math.PI / 2]) for (const [i, c] of [green ? DIM : RED, DIM, green ? GREEN : DIM].entries()) {
    const side = within(f, turned([0, 0, 0], way))
    const g = within(side, turned([0.41 * k, (-0.15 - i * 0.6) * k, 0], 0, 0, -Math.PI / 2))
    lathe(s, g, [[0, 0.25 * k], [0.06, 0.21 * k]], c, far ? 6 : 12, c === DIM ? STUFF.gloss : STUFF.glow, 'top')
    if (!far) box(s, within(side, turned([0.5 * k, (0.12 - i * 0.6) * k, 0], 0)), [0.14 * k, 0.03, 0.26 * k], ink)
  }
}
/** A honk: three arcs of it come out of whoever honks, towards the zebra. */
function loud(s: Sink, r: Racer, u: number, shot: Shot): void {
  const f = frameOf(r), far = Math.hypot(f.o[0] - shot.at[0], f.o[2] - shot.at[2])
  if (far > 60) return
  for (let i = 0; i < 3; i++) {
    const d = 2.2 + i * 0.75 + u * 1.6, thick = 0.2 * (1 - u * u) * (1 - i * 0.12)
    const p = (a: number, more: number): V3 => within(f, turned([Math.cos(a) * (d + more), 1.7 + Math.sin(a) * (d + more) * 0.62, 0], 0)).o
    const q = (a: number, more: number): V3 => within(f, turned([Math.cos(a) * (d + more), 1.7, Math.sin(a) * (d + more) * 0.8], 0)).o
    for (const line of [p, q]) for (let k = -4; k < 4; k++) {
      const [a, b] = [k * 0.13, (k + 1) * 0.13]
      s.quad(line(a, -thick), line(b, -thick), line(b, thick), line(a, thick), f.y, white, STUFF.flat)
    }
  }
}
/** Green for the first time: off it comes. */
const lightFalls = (s: State): boolean => {
  const me = s.cast[LIGHT_ID] as Light | undefined
  return !!me && me.green > LASTS && !s.ride.air
}
