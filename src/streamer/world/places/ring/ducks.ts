import { turned, type Frame } from '../../../deadwatch/ending/mesh'
import { lives, wobble } from '../../cast/craft/alive'
import { drawRacer, SIZES, WHO } from '../rally/racerdraw'
import { confetti, rays } from '../../isle/finds'
import { whatFor } from '../../isle/whatfor'
import { say } from '../../ride'
import { lastSaid } from '../../ride/moments'
import { uncut } from '../../draw/kept'
import { heightAt } from '../../solid'
import { holds } from '../../solid/cuts'
import type { Actor, Body, Site, State, V3, World } from '../../types'
import { AT as WALL, breakThrough } from './cartons'
import { along, LONG, whereOn } from './road'

// The five racing ducks have found the ring road: twelve metres a second, and both lanes are theirs. They look straight ahead,
// go through whatever is closed, and through him. They come with the update `now with ducks`; until then nobody sees them.

interface Duck { /** How fast it falls, through a hole in the road (isle/cursor). */ sinks?: number; s: number; side: number; v: number; y: number; hit: number; spin: number; turn: number;
  /** Hit so hard that it flies, like a pin: ticks since then, and to which side. */ fly?: { t: number; side: number } | null }
export interface DucksMe { out: boolean; all: Duck[] }
const ID = 'ring.ducks'
/** A lap in a minute and a half. They start half way round, and not all at once. */
const FAST = 12, FROM = 520, APART = 17, HIT = 55
/** From so hard on it flies: ticks, how high, how far beside the road; and whoever it comes past within so many metres in its first ticks flies too. */
const FLY = { hard: 13, long: 104, high: 7.4, wide: 6.4, near: 6.5, next: 5 }

const frame = (d: Duck): Frame => {
  const u = d.fly ? d.fly.t / FLY.long : 0, arc = Math.sin(Math.min(1, u) * Math.PI)
  const p = along(d.s, d.side + (d.fly ? d.fly.side * FLY.wide * arc : 0))
  // Head over tail, and round, and down on all four again.
  if (d.fly) return turned([p.x, d.y + 4 * FLY.high * u * (1 - u), p.z], p.yaw + 6.283 * Math.sign(d.fly.side) * u, d.fly.side * 0.7 * arc, 12.566 * u)
  return turned([p.x, d.y, p.z], p.yaw + (d.hit ? d.spin * (d.hit / HIT) ** 2 : 0))
}
/** Up it goes, and is quicker than whoever hit it. */
function launch(s: State, me: DucksMe, i: number): void {
  const d = me.all[i]!
  Object.assign(d, { hit: 0, v: Math.max(d.v, FAST) * 1.15, fly: { t: 0, side: Math.sign(d.side || (i % 2 ? 1 : -1)) * (0.45 + 0.3 * (i % 3)) } })
  say(s, 'quack', 3, frame(d).o, 1, WHO[i])
  say(s, 'knock', 2, frame(d).o, 0.7, 'pin')
  if (me.all.every((o) => o.fly)) say(s, 'strike', 5, frame(d).o, 1, 'ducks')
}
const gap = (a: number, b: number): number => ((b - a + LONG * 1.5) % LONG) - LONG / 2

const fresh = (out: boolean): DucksMe => ({ out, all: WHO.map((_, i) => ({ s: FROM - i * APART, side: i % 2 ? 2 : -2, v: FAST, y: 6, hit: 0, spin: 0, turn: 0 })) })

export function ducks(site: Site): void {
  site.actor({
    id: ID, at: [0, 5, 0], wakes: 1e4, seen: 1e4, traffic: true,
    begin: () => fresh(false),
    step(me, s, w) {
      if (!me.out) return
      const him = whereOn(s.ride.at[0], s.ride.at[2])
      me.all.forEach((d, i) => drive(d, i, me, s, w, him))
    },
    body: (me) => (me.out ? me.all : []).map((d, i): Body => {
      const f = frame(d)
      const [x, z, high] = SIZES[WHO[i]]
      return { shape: 'box', f: { ...f, o: [f.o[0], f.o[1] + high / 2 + 0.15, f.o[2]] }, half: [x, high / 2, z], floor: 'metal', v: [f.x[0] * d.v, 0, f.x[2] * d.v], bounce: 0.3 }
    }),
    hit(me, i, hard, s) {
      const d = me.all[i]
      if (hard < 2 || d.hit || d.fly) return
      if (hard >= FLY.hard) return launch(s, me, i)
      Object.assign(d, { hit: HIT, spin: 6.283 * (i % 2 ? 1 : -1), v: d.v * 0.4 })
      say(s, 'quack', 2, frame(d).o, Math.min(1, hard / 10), WHO[i])
    },
    draw(me, sink, s, shot) {
      if (!me.out) return
      // Where the first of them was hit it flashes, and paper flies for whoever has them all.
      const hit = lastSaid(s, 'strike', 'ducks')
      if (hit && s.tick - hit.tick < 80) {
        const u = (s.tick - hit.tick) / 80, top: V3 = [hit.at[0], hit.at[1] + 2.5, hit.at[2]]
        confetti(sink, top, u, hit.tick, 60)
        rays(sink, top, shot, Math.min(1, u * 2.4), s.tick / 60, 4)
        whatFor(sink, s, shot, 'all five ducks', u)
      }
      me.all.forEach((d, i) => {
        const f = frame(d)
        const far = Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2])
        if (far > 320) return
        const t = s.tick / 60 + i * 1.7
        const limp = WHO[i] === 'shoe' && d.v > 2 ? Math.abs(Math.sin(t * 4.2)) * 0.32 : 0
        const draw = (): unknown => drawRacer(sink, WHO[i], limp ? { ...f, o: [f.o[0], f.o[1] + limp, f.o[2]] } : f, {
          t, live: lives(s, d, i + 1), shake: d.hit ? wobble((HIT - d.hit) / 60) : 0, turn: d.turn, drive: t * 0.8, far: far > 48 ? 1 : 0, bag: 6, steer: Math.max(-1, Math.min(1, (along(d.s + 6).yaw - along(d.s).yaw) * 2)),
        })
        if (d.sinks) uncut(sink, draw)
        else draw()
      })
    },
  } satisfies Actor<DucksMe>)
}

function drive(d: Duck, i: number, me: DucksMe, s: State, w: World, him: { s: number; side: number }): void {
  if (d.hit) d.hit--
  if (d.fly) {
    d.fly.t++
    // It takes along whoever stands near it.
    if (d.fly.t === FLY.next) me.all.forEach((o, j) => {
      if (!o.fly && Math.hypot(gap(d.s, o.s), o.side - d.side) < FLY.near) launch(s, me, j)
    })
    d.s = (d.s + d.v / 60 + LONG) % LONG
    d.turn += d.v / 60 / 0.4
    stands(d, w)
    if (d.fly.t < FLY.long) return
    // Down again, on its wheels, and as if nothing had been.
    d.fly = null
    d.hit = 20
    d.spin = 0
    say(s, 'land', 1, frame(d).o, 0.6, 'duck')
  }
  // They pass each other all the time, and use all of the road for it.
  let want = FAST * (1 + 0.1 * Math.sin(s.tick / 400 + i * 1.9))
  let lane = 2.3 * Math.sin(s.tick / 210 + i * 2.4)
  me.all.forEach((o, j) => {
    const g = gap(d.s, o.s)
    if (j === i || g < 0 || g > 9) return
    if (Math.abs(o.side - d.side) < 2.4) want = Math.min(want, o.v * 0.94)
    lane = o.side > 0 ? -2.4 : 2.4
  })
  // One quack for whoever is in the way. Nobody brakes.
  const ahead = gap(d.s, him.s)
  if (ahead > 0 && ahead < 22 && Math.abs(him.side) < 5 && (s.tick + i * 9) % 48 === 0) say(s, 'quack', 1, frame(d).o, 0.6, WHO[i])
  if (Math.abs(gap(d.s, WALL)) < 4) breakThrough(s, FAST, d.side)
  d.v += Math.max(-0.2, Math.min(0.09, (d.hit ? 2 : want) - d.v))
  d.side += Math.max(-0.035, Math.min(0.035, lane - d.side)) * Math.min(1, d.v / 6)
  d.s = (d.s + d.v / 60 + LONG) % LONG
  d.turn += d.v / 60 / 0.4
  const p = along(d.s, d.side)
  // The road is gone, and nobody told it: down it goes, and comes out of the sky.
  if (d.sinks || s.cuts?.some((c) => c.gone && !c.moved && !c.thing && holds(c, [p.x, d.y, p.z]))) {
    d.sinks = (d.sinks ?? 0) + 0.45
    d.y -= d.sinks / 60
    if (d.sinks === 0.45) say(s, 'quack', 2, frame(d).o, 1, WHO[i])
    if (d.y < -30) Object.assign(d, { sinks: undefined, y: 60 })
    return
  }
  stands(d, w)
}
/** Up and down with the road. */
function stands(d: Duck, w: World): void {
  const p = along(d.s, d.side), y = w.solid.under(p.x, d.y + 1.4, p.z)?.y ?? heightAt(w.land, p.x, p.z)
  d.y += Math.max(-0.2, Math.min(0.2, y - d.y))
}

/** They are there from now on. */
export function letOut(s: State): void {
  s.cast[ID] = fresh(true)
}
export const ducksOut = (s: State): boolean => !!(s.cast[ID] as DucksMe | undefined)?.out
