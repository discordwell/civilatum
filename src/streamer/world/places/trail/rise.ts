import { atIn, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { sides } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { say } from '../../ride'
import type { Actor, Body, Many, Site, State } from '../../types'
import { at, into } from './bake'
import { bowl, drawPeg, hopTo, newPeg, stepPeg, type One } from './crowd'
import { BACKS, DOOR, HIGH, HOUSES, STRUT, WALK, WINDOW, type House } from './fronts'
import { onStreet } from './ground'
import { dust } from './dust'
import { BUTTES, NOTHING, type Butte } from './buttes'

// THE TOWN STANDS UP. Nobody has come by here since 1985, so the houses lie on their backs, and those who live in them lie on the houses,
// asleep. When somebody rolls in through the folder the storekeeper rings, and the main street stands up in front of him: one house after the
// other, clack, clack, clack, and whoever slept on one is thrown out into the street by it, lands, and stands there as if he had always done.
// At last, slowly, with a creak one hears as far as the beach, the mountains. When he is gone it all lies down again, with a sigh.

/** How far each leans back from upright, in radians, and how fast it goes; lying it is a quarter turn. */
interface Leaf { b: number; v: number; /** The tick at which it goes up or down, and the one at which it last struck something. */ from: number; struck: number }
export interface TownMe { /** Nobody has looked yet. */ fresh: boolean; up: boolean; since: number; /** The tick since which all of it is on its way up: the bank is before that. */ all: number; /** The mountains stand: not for whoever has come near them. */ far: boolean; now: number; leaves: Record<string, Leaf>; pegs: One[]; /** Which of them are still lying on their house. */ abed: boolean[]; /** He is not in the street: from where he is one sees what is behind it. */ behind: boolean; /** What they have just seen of him. */ feels: { what: 'fall' | 'save'; tick: number } | null }

const LYING = Math.PI / 2
/** The bank stands so many ticks after the bell: one hears it from outside. The others wait until he is so many metres down the street and his eye is through the
 * folder's door, or for so many ticks. Then one after the other, `next` ticks apart; and after them the mountains. */
const UP = { bank: 12, sees: 5.5, waits: 170, next: 17, buttes: 66, between: 24 } as const
/** When they lie down again: from the bell to the first, and from each to the next. */
const DOWN = { first: 20, next: 26 } as const
const NEVER = 1e9
/** Radians a second faster each second: a house, and a mountain. */
const PUSH = { house: 6.2, butte: 1.5 } as const
/** Somebody is here from this many metres before the folder on; and gone when he is so far out again, or so far beside the place. */
const COMES = 7.5, GOES = 15
const HERE = { x: -238, z: 90, rx: 100, rz: 92 } as const
const ORDER: readonly House[] = ['bank', 'saloon', 'undertaker', 'hotel']
/** Who sleeps on which house: along it from its foot, and across; and where he stands when it does. */
const BEDS: readonly (readonly [House, along: number, across: number, x: number, z: number])[] = [
  ['bank', 4.4, -2.7, 1.5, -2.9], ['saloon', 3.1, -2.6, 1.5, -2.9], ['saloon', 5.9, 1.9, 1.6, 2.6], ['undertaker', 5.2, 1.6, 1.6, 2.6], ['hotel', 3.1, -2.7, 1.5, -2.9], ['hotel', 6.3, 2.1, 1.6, 2.6],
]
/** Each strikes a note of its own when it stands: after four of them the town has said good evening. */
const NOTES: Readonly<Record<House, number>> = { bank: 67, undertaker: 72, saloon: 76, hotel: 79 }
/** So near they see how he fares, in metres; and for how many ticks they show it. */
const SEES = 34, FEELS = 80
export const TOWN = 'trail.town'

/** How far a house leans back now, 0 when it stands. */
export const leanOf = (s: State, id: House): number => (s.cast[TOWN] as TownMe | undefined)?.leaves[id]?.b ?? 0
/** Its frame, leaning back so far. */
export const leant = (f: Frame, b: number): Frame => at(f, [0, 0, 0], 0, 0, b)

const comes = (s: State): boolean => {
  const [x, , z] = s.ride.at
  return onStreet(x, z).u > -COMES && Math.abs(x - HERE.x) < HERE.rx && Math.abs(z - HERE.z) < HERE.rz
}
const gone = (s: State): boolean => {
  const [x, , z] = s.ride.at
  return onStreet(x, z).u < -GOES || Math.abs(x - HERE.x) > HERE.rx + 12 || Math.abs(z - HERE.z) > HERE.rz + 12
}
/** One thing that swings, one tick on. It strikes the ground at either end, and springs back a little. */
function swing(l: Leaf, up: boolean, push: number, t: number): 'stands' | 'lies' | null {
  if (t < l.from) return null
  if (up) {
    if (l.b <= 0 && !l.v) return null
    l.v -= push / 60
    l.b += l.v / 60
    if (l.b > 0) return null
    l.b = 0
    const hard = -l.v
    l.v = hard > 0.5 ? hard * 0.24 : 0
    if (t - l.struck < 60) return null
    l.struck = t
    return 'stands'
  }
  if (l.b >= LYING && !l.v) return null
  l.v += (push * 0.12 + Math.sin(l.b) * push * 0.55) / 60
  l.b += l.v / 60
  if (l.b < LYING) return null
  l.b = LYING
  l.v = l.v > 0.9 ? -l.v * 0.14 : 0
  if (t - l.struck < 60) return null
  l.struck = t
  return 'lies'
}

/** The shapes of a house that stands: of its wall, and round what is open in it. */
export function wallOf(id: House, f: Frame): Body[] {
  const high = HIGH[id]
  const wall = (z: number, low: number, top: number, half: number): Body => ({ shape: 'box', f: at(f, [0, (low + top) / 2, z]), half: [0.3, (top - low) / 2, half], floor: 'wood' })
  // The saloon's roof stands on four posts.
  if (id === 'saloon') return [wall(0, 0, high, 4), ...[-3.8, -1.75, 1.75, 3.8].map((z): Body => ({ shape: 'box', f: at(f, [2.35, 2.7, z]), half: [0.12, 2.7, 0.12], floor: 'wood' }))]
  if (id !== 'bank') return [wall(0, 0, high, 4)]
  return [...sides.map((k) => wall((k * (DOOR.wide + 4)) / 2, 0, high, (4 - DOOR.wide) / 2)), wall(0, DOOR.high, high, DOOR.wide)]
}

/** What holds it up, on its left and on its right: so high on its back, so long. */
const STRUTS = (id: House): readonly (readonly [high: number, long: number])[] => [[HIGH[id] * 0.76, 8.4], [HIGH[id] * 0.36, 4]]
/** The frame of a strut, along it from its nail to its foot on the ground, when the house leans back so far. */
function strut(f: Frame, b: number, high: number, long: number, k: number): Frame {
  const [x, y] = [-Math.sin(b) * high - Math.cos(b) * 0.4, Math.max(Math.cos(b) * high - Math.sin(b) * 0.4, 0.2)], run = Math.sqrt(Math.max(0.01, long * long - y * y))
  return at({ ...f, o: atIn(f, [x, y, k * 2.9]) }, [0, 0, 0], Math.PI, 0, -Math.atan2(y + 0.1, run))
}

const cells = (n: number): Many['at'] => new Float32Array(n * 12)
function lay(out: Float32Array, i: number, f: Frame, stretch = 1): void {
  out.set([...f.o, f.x[0] * stretch, f.x[1] * stretch, f.x[2] * stretch, ...f.y, ...f.z], i * 12)
}

export function townRises(site: Site, houses: Readonly<Record<House, Frame>>): void {
  const mid = houses.saloon.o
  const all: readonly House[] = ORDER
  /** Where he lies on a house that leans back so far. */
  const bed = (n: number, b = LYING): V3 => { const [id, along, across] = BEDS[n]!; return atIn(leant(houses[id], b), [0.3, along, across]) }
  /** Where he stands by day: on the walk, before it where there is none. */
  const post = (n: number): { at: V3; yaw: number } => {
    const [id, , , x, z] = BEDS[n]!, f = houses[id], p = at(f, [x, 0, z]).o
    return { at: [p[0], f.o[1] + (id === 'undertaker' || id === 'saloon' ? WALK.high : 0), p[2]], yaw: Math.atan2(-f.x[2], f.x[0]) }
  }
  /** On the ground, on a walk or on a house that lies there. */
  const ground = (x: number, _y: number, z: number): number => {
    const low = site.land(x, z) || 0
    for (const id of all) {
      const [dx, , dz] = into(houses[id], [x, 0, z])
      if (Math.abs(dz) < 4 && dx > 0.2 && dx < WALK.out + 0.2 && (id === 'undertaker' || id === 'saloon')) return Math.max(low, houses[id].o[1] + WALK.high)
    }
    return low
  }
  // Their frames, written anew in each picture.
  const frames = new Map<string, Float32Array>(all.map((id) => [id, cells(1)]))
  const backs = new Map<string, Float32Array>(all.map((id) => [id, cells(1)]))
  const struts = cells(all.length * 4), hills = new Map<Butte, Float32Array>(BUTTES.map((b) => [b, cells(1)]))

  const actor: Actor<TownMe> = {
    id: TOWN, at: mid, wakes: 240, seen: 520,
    begin: () => ({ fresh: true, up: false, far: false, since: -1e6, all: NEVER, now: 0,
      leaves: Object.fromEntries([...all, ...BUTTES.map((b) => b.id)].map((id) => [id, { b: LYING, v: 0, from: 0, struck: -1e6 }])),
      pegs: BEDS.map((_, n) => newPeg(bed(n), n * 1.7, n + 2, { tip: LYING, way: n * 2.4 })), abed: BEDS.map(() => true), feels: null, behind: false }),
    step(me, s) {
      const t = (me.now = s.tick)
      if (me.fresh) {
        me.fresh = false
        // Whoever begins in the middle of it (a run that was saved, a spot) finds it standing, as he left it.
        const { u, v } = onStreet(s.ride.at[0], s.ride.at[2])
        if (comes(s) && (u > 4 || Math.abs(v) > 9)) {
          const far = s.ride.at[0] > NOTHING
          Object.assign(me, { up: true, far, since: t, all: t })
          for (const [id, l] of Object.entries(me.leaves)) if (far || id in HIGH) Object.assign(l, { b: 0, v: 0, from: t })
          me.pegs.forEach((p, n) => { const { at: o, yaw } = post(n); me.abed[n] = false; Object.assign(p, { at: o, from: o, to: o, yaw, tip: 0 }) })
        }
      }
      if (me.up ? gone(s) : comes(s)) {
        me.up = !me.up
        me.since = t
        me.all = NEVER
        ;[...all].reverse().forEach((id, i) => { me.leaves[id]!.from = me.up ? (id === 'bank' ? t + UP.bank : NEVER) : t + DOWN.first + i * DOWN.next })
        if (me.up) say(s, 'bell', 2, mid, 1, 'town')
      }
      const his = onStreet(s.ride.at[0], s.ride.at[2])
      me.behind = Math.abs(his.v) > 8.6 || his.u > 46
      if (me.up && me.all === NEVER && (his.u > UP.sees || t - me.since > UP.waits)) {
        me.all = t
        all.forEach((id, i) => { if (id !== 'bank') me.leaves[id]!.from = t + (i - 1) * UP.next })
      }
      for (const id of all) {
        const l = me.leaves[id]!, f = houses[id]
        // Not from under his feet, not onto his head, and not through his eye, which is behind him.
        const [x, y, z] = into(f, s.ride.at), lies = l.b > LYING - 0.05, room = lies ? 5 : 0
        if (l.from < NEVER && Math.abs(z) < 5 + room && x < 0.8 && x > -HIGH[id] - 1.5 - room && y < HIGH[id] && (me.up ? lies : l.b < 0.05)) l.from = Math.max(l.from, t + 20)
        // Whoever lies on his face gets up first.
        if (id === 'hotel' && (s.cast['trail.hotel'] as { does?: string } | undefined)?.does !== 'stands' && l.from < NEVER) l.from = Math.max(l.from, t + 20)
        if (t === l.from && (me.up ? l.b > 0 : l.b < LYING)) say(s, 'creak', 1, f.o, 0.7, 'plank')
        const struck = swing(l, me.up, PUSH.house, t)
        if (struck === 'stands') {
          say(s, 'slam', 2, f.o, 0.8, id)
          say(s, 'note', 1, f.o, 0.8, `bar:${NOTES[id]}`)
          // The last of them: now it is a town, and worth a film (film/card.ts has the words).
          if (id === 'hotel') say(s, 'howdy', 4, mid, 1)
        }
        else if (struck === 'lies') say(s, 'knock', 2, at(f, [-5, 0, 0]).o, 0.8, 'plank')
      }
      const far = me.all < NEVER && s.ride.at[0] > (me.far ? NOTHING : NOTHING + 5)
      if (far !== me.far) {
        me.far = far
        BUTTES.forEach((b, i) => { me.leaves[b.id]!.from = t + (far ? UP.buttes + i * UP.between : i * 22) })
      }
      for (const b of BUTTES) {
        const l = me.leaves[b.id]!
        if (t === l.from) say(s, 'creak', 1, [b.x * 0.75, 8, b.z * 0.75], 0.5, 'plank')
        if (swing(l, far, PUSH.butte, t)) say(s, 'slam', 2, [b.x * 0.75, 8, b.z * 0.75], 0.5, 'butte')
      }
      // He falls, and they cannot look; he has caught himself, and they hop.
      for (const m of s.moments) if (m.tick === t && (m.kind === 'fall' || m.kind === 'save') && Math.hypot(m.at[0] - mid[0], m.at[2] - mid[2]) < SEES) me.feels = { what: m.kind, tick: t }
      const felt = me.feels && t - me.feels.tick < FEELS ? me.feels : null
      me.pegs.forEach((p, n) => {
        if (felt && !me.abed[n] && !p.down && !p.hop) {
          const late = t - felt.tick - 4 - n * 3
          if (felt.what === 'fall') p.squash = Math.max(p.squash, late > 0 && late < 44 ? 0.3 : 0)
          else if (late > 0 && late % 26 === 0) hopTo(p, p.at)
        }
        const [id, along] = BEDS[n]!, l = me.leaves[id]!
        if (me.abed[n]) {
          // He lies on it, and goes up with it as far as he can hold on.
          p.at = bed(n, l.b)
          p.tip = LYING
          if (l.b > 0.95 || !me.up) return
          me.abed[n] = false
          const out = houses[id].x, fast = 3.2 + along * 0.5
          p.down = t - 40
          p.v = [out[0] * fast, 4.4 + (n % 2) * 1.2, out[2] * fast]
          p.tipV = 0
          say(s, 'peg', 1, p.at, 0.6)
          return
        }
        if (me.up || l.b < LYING || l.v) {
          bowl(p, s)
          stepPeg(p, s, post(n), ground)
          return
        }
        // His house lies there again: he goes to bed.
        const his = bed(n)
        if (p.down) return stepPeg(p, s, post(n), ground)
        if (p.hop || Math.hypot(his[0] - p.at[0], his[2] - p.at[2]) > 0.3) return stepPeg(p, s, { at: his, yaw: p.yaw }, () => his[1])
        p.tip += 0.06
        if (p.tip >= LYING) me.abed[n] = true
      })
    },
    body(me) {
      return all.flatMap((id) => (me.leaves[id]!.b > 0.12 ? [] : [...(id === 'hotel' ? [] : wallOf(id, houses[id])),
        ...STRUTS(id).flatMap(([high, long]) => sides.map((k): Body => ({ shape: 'box', f: at(strut(houses[id], 0, high, long, k), [long / 2, 0, 0]), half: [long / 2, 0.15, 0.15], floor: 'wood' })))]))
    },
    copies(me) {
      const out: Many[] = []
      let n = 0
      for (const id of all) {
        const f = houses[id], b = me.leaves[id]!.b, g = leant(f, b)
        if (id !== 'hotel') {
          lay(frames.get(id)!, 0, g)
          out.push({ prop: HOUSES[id], at: frames.get(id)!, n: 1 })
        }
        const says = BACKS[id]
        if (says && me.behind) {
          lay(backs.get(id)!, 0, g)
          out.push({ prop: says, at: backs.get(id)!, n: 1 })
        }
        // The struts hang on its back by a nail, and their feet slide out over the ground as it goes down.
        for (const [high, long] of STRUTS(id)) for (const k of sides) lay(struts, n++, strut(f, b, high, long, k), long)
      }
      out.push({ prop: STRUT, at: struts, n })
      for (const b of BUTTES) {
        const { b: lean } = me.leaves[b.id]!
        if (lean >= LYING) continue
        lay(hills.get(b)!, 0, leant(turned([b.x, b.y, b.z], b.yaw), lean))
        out.push({ prop: b.prop, at: hills.get(b)!, n: 1 })
      }
      return out
    },
    draw(me, sink, s, shot) {
      const near = Math.hypot(mid[0] - shot.at[0], mid[2] - shot.at[2])
      if (near > 190) return
      const winces = me.feels?.what === 'fall' && s.tick - me.feels.tick < 50
      me.pegs.forEach((p, n) => drawPeg(sink, p, shot, me.abed[n] ? { lids: 1 } : { ...(winces && !p.down && { lids: 0.9 }), live: p.down ? undefined : lives(s, me, n) }))
      for (const id of all) {
        const l = me.leaves[id]!, stands = l.b < 0.5
        dust(s, id, l.struck, at(houses[id], [stands ? 0.5 : -5, 0, 0]), stands ? 4.4 : 5, stands ? 0.5 : 5, stands ? 18 : 24)
      }
    },
  }
  site.actor(actor)
}
/** Whether he is in the open window of the HOTEL, at so much of its height. */
export const inWindow = (y: number, z: number): boolean => Math.abs(z) < WINDOW.wide && y > WINDOW.low && y < WINDOW.high
