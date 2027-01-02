import { add, atIn, cross, dice, mix3, mul, smooth, sub, turned, unit, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { FEAST, goalOf, liftsOf, meOf, type LiftActor } from '../isle/lift'
import { pileOf } from '../isle/pile'
import { heart } from '../ride/fall'
import { along } from '../ride/frame'
import { lastSeen } from '../ride/lent'
import { waterAt } from '../ride/water'
import { heightAt } from '../solid'
import type { Actor, Cone, Many, Shot, Site, State, World } from '../types'
import { FLOWERS, YARD, type Flower } from './flora/sown'
import { PLANT, yardAt } from './flora/stands'
import { Soft } from './folk/kit'
import { seenAt } from './folk/staged'
import type { GuestActor } from './guest'
import { flameAt } from './hours'
import { told } from './now'
import type { Want } from './slice'
import { endOf, readies, sized, SLICE, STRING, TALL, TWIGS } from './twig'

// Somebody is home. The sun falls on the two of them, a twig comes up beside his door and bends over it, and on that the slice he wore hangs from now on and turns in the wind; round it flowers open one after the other (`doorsteps`). All of it stays for good: so one sees from afar who lives where, and nobody has written it anywhere.

const wants = (a: LiftActor): Want | null => (a as Partial<GuestActor>).guest?.wants ?? null
/** Seconds after he is there: the twig comes up, his slice hangs, the first flower opens, from one to the next, and after which nothing grows any more. */
const T = { twig: 0.25, up: 0.9, hangs: 0.95, blooms: 1.2, each: 0.13, rests: 6 } as const
const MANY = 13
/** From its middle to the bark, in metres; and at most a quarter of what his wheel is beside it in the picture, when he rides past: it is a thing by the way, and he is what one looks at (an art director, 2027-01-01). */
const LARGE = 0.36, WHEEL = 2.6
/** Somebody's face: so large, in metres, with room round it, so that twig and slice are gone before they are there; and so soon they go. */
const FACE = 1.15, GOES = 15
/** Is that before somebody's face, in the picture? */
function before(shot: Shot, at: V3, r: number, face: V3, room: number): boolean {
  const p = shot.see(at), q = shot.see(face), all = shot.h / (2 * Math.tan(shot.wide / 2))
  return !!p && !!q && p.far < q.far + 0.5 && Math.hypot(p.x - q.x, p.y - q.y) < (r * all) / p.far + (room * all) / q.far
}

/** The twig of whoever lives there (twig.ts): which of them, and where it stands when it has grown so far. As high as he needs it, and its end over him. */
const ownOf = (id: string): number => id.charCodeAt(1) % TWIGS.length
function stands({ foot, over }: { foot: V3; over: V3 }, grown: number): Frame {
  const k = ((over[1] - foot[1]) / TALL) * grown, to = Math.hypot(over[0] - foot[0], over[2] - foot[2]) || 1, [c, s] = [(over[0] - foot[0]) / to, (over[2] - foot[2]) / to]
  return { o: foot, x: [c * k, 0, s * k], y: [0, k, 0], z: [-s * k, 0, c * k] }
}
/** As they stand in the picture that is drawn now: whether one of them is before a face is known only there, and the painter asks for copies right after that. */
const shown = new WeakMap<object, readonly Many[]>()

/** For each who is home: from which side one saw it when he came, and where the twig comes up: behind him and away from the mouse, for before him it would stand before their faces. Two angles on the map, and they stay as they are. */
type Homes = Record<string, readonly [from: number, twig: number]>
const angle = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])
/** Where it comes up, and where its end hangs. */
function doorOf(w: World, a: LiftActor, home: V3, twig: number): { foot: V3; over: V3 } {
  const wide = Math.max(1.5, a.lift.reach ?? 0) + 0.6, x = home[0] + Math.cos(twig) * wide, z = home[2] - Math.sin(twig) * wide, y = w.solid.under(x, home[1] + 1.5, z)?.y
  return { foot: [x, (y !== undefined && Math.abs(y - home[1]) < 1.4 ? y : home[1]) - 0.1, z], over: [home[0] + (x - home[0]) * 0.55, home[1] + Math.max(a.lift.room ?? 0, a.lift.tall) + 2.2, home[2] + (z - home[2]) * 0.55] }
}

/** Everybody's face, and how much room there is round it, in metres: his, those of whoever rides along, the jackdaw's, and that of whoever lives here. */
function faces(w: World, s: State, a: LiftActor, home: V3): (readonly [V3, number])[] {
  const his: V3 = s.fall ? heart(s) : along(s, 3.05), daw = seenAt(s)
  return [[his, FACE], ...pileOf(w, s).map(({ a: { lift }, me }) => [add(me.at, [0, 1, 0], lift.tall * 0.7), 0.7] as const), ...(daw ? [[add(daw, [0, 1, 0], 0.7), 0.9] as const] : []), [add(home, [0, 1, 0], a.lift.tall * 0.7), a.lift.tall * 0.3]]
}

/** Who is home, and for how many seconds. */
const those = (w: World, s: State): { a: LiftActor; t: number }[] => liftsOf(w).flatMap((a) => { const me = meOf(s, a.id); return me?.does === 'there' ? [{ a, t: me.got === undefined ? 1e3 : (s.tick - me.since) / 60 }] : [] })
const ID = 'alp.homes'

/** Numbers of a flower at somebody's door: those of a plant (flora/stands.ts), and how far it has opened, 0 to 1. */
export const STEP = PLANT + 1
export interface Doorstep { flower: Flower; plants: Float32Array; /** All of them are open, and nothing about it changes any more. */ rests: boolean }
/** Metres round a home in which one looks what flowers there already. */
const ROUND_HIM = 14
const steps = new WeakMap<State, Map<string, Doorstep>>()
/**
 * What opens at the door of whoever is home. They are plants of the meadow as all others are, and its painter draws them (draw/alp/meadow.ts): so they stand in the wind, make way for him and lie low before the lens. They had been daisies of their own, large and cut out of paper, and nine pictures had one of them before his cheese (an art director, 2027-01-01). Where gentians grow it is
 * gentians: white ones among those were "a packet of paper decorations".
 */
export function doorsteps(w: World, s: State): readonly Doorstep[] {
  const from = s.cast[ID] as Homes | undefined
  if (!from) return []
  let all = steps.get(s)
  if (!all) steps.set(s, (all = new Map()))
  return those(w, s).flatMap(({ a, t }) => {
    const his = from[a.id], had = all.get(a.id)
    if (!his || t < T.blooms) return []
    if (had?.rests) return [had]
    const home = goalOf(w, a.lift, s)
    if (!home) return []
    const on = (v: number): number => Math.floor(v / YARD), nth = FLOWERS.indexOf('gentian')
    const blue = [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => { const l = yardAt(w, on(home[0]) + i, on(home[2]) + j)[nth]!; for (let q = 0; q < l.length; q += PLANT) if (Math.hypot(l[q]! - home[0], l[q + 1]! - home[2]) < ROUND_HIM) return true; return false }))
    const list: number[] = []
    for (let i = 0; i < MANY; i++) {
      const q = (n: number): number => dice(a.id.charCodeAt(1) * 31 + i * 5 + n), b = -his[0] + 0.95 + ((i + q(1) * 0.7) / MANY) * (Math.PI * 2 - 1.9), far = (a.lift.reach ?? 1) + 1.4 + q(2) * 1.6, x = home[0] + Math.cos(b) * far, z = home[2] + Math.sin(b) * far
      // (Round the frog's place is his pond, and none of them grows up out of that.)
      if ((waterAt(w, x, z) ?? -Infinity) < heightAt(w.land, x, z)) list.push(x, z, q(3), q(4), smooth((t - T.blooms - i * T.each) / 0.7))
    }
    const now: Doorstep = { flower: blue ? 'gentian' : 'daisy', plants: Float32Array.from(list), rests: t > T.rests }
    all.set(a.id, now)
    return [now]
  })
}

export function welcomes(site: Site): void {
  let world: World | null = null
  const actor: Actor<Homes> = {
    id: ID, at: [0, 0, 0], wakes: 1e4, seen: 1e4, roams: true,
    begin: () => ({}),
    step(me, s, w) {
      world = w
      for (const a of liftsOf(w)) if (meOf(s, a.id)?.does === 'rides') readies(ownOf(a.id))
      for (const { a, t } of those(w, s)) {
        const home = me[a.id] || t < T.twig ? null : goalOf(w, a.lift, s), eye = t < FEAST ? lastSeen(s)?.at : undefined
        if (!home) continue
        const from = eye ? angle(home, eye) : a.id.charCodeAt(0) * 2.4
        const side = Math.sin(angle(home, s.ride.at) - from) > 0 ? -1 : 1
        // Where nothing stands and one sees it from there: in the garden it had come up in the basket.
        // And not before the two of them: at the bridge it had stood across his laugh. Whoever has gone on from there, into the water, is looked at from that side (2027-01-01).
        const gone = sub(meOf(s, a.id)!.at, home), past = (p: V3): boolean => Math.hypot(gone[0], gone[2]) < 3 || (p[0] - home[0]) * gone[0] + (p[2] - home[2]) * gone[2] < 0
        const free = (twig: number): boolean => { const { foot, over } = doorOf(w, a, home, twig); return past(foot) && [foot, over].every(([x, , z]) => (w.solid.under(x, home[1] + 14, z)?.y ?? 99) < home[1] + 1.4) && !w.solid.touch(over, 0.8).length && (!eye || !w.solid.ray(eye, over)) }
        me[a.id] = [from, from + side * ([2.4, 2.8, 2, 3.14, -2.8, -2.4, -2, 1.6].find((k) => free(from + side * k)) ?? 2.4)]
      }
    },
    // The sun is on the two of them; and when that has gone, a candle: in the blue of the evening the dormouse had been as yellow as a lemon, and nothing was there to say why (two art directors, 2027-01-02).
    lights: (_me, s): Cone[] => (world ? those(world, s) : []).flatMap(({ a, t }) => {
      const k = Math.min(1, t * 1.6, (FEAST + 0.6 - t) * 1.1), home = k > 0 && goalOf(world!, a.lift, s)
      const c = mix3([2.6, 2, 1.2], [0.75, 0.42, 0.15], flameAt(told(s).hour ?? 0))
      return home ? [{ at: home, r: 3.4 + (a.lift.reach ?? 1) * 0.5, high: 15, hue: [c[0] * k, c[1] * k, c[2] * k], air: 0.34 * k, sunny: true }] : []
    }),
    copies: (me) => shown.get(me) ?? [],
    draw(me, _sink, s, shot, w) {
      const now = s.tick / 60, all: Many[] = []
      shown.set(me, all)
      for (const { a, t } of those(w, s)) {
        const his = me[a.id], home = goalOf(w, a.lift, s), want = wants(a)
        if (!his || !home || Math.hypot(home[0] - shot.at[0], home[2] - shot.at[2]) > 130) continue
        const [from, turn] = his, door = doorOf(w, a, home, turn), { foot, over } = door, own = ownOf(a.id)
        // Before a face there is neither twig nor slice: it ducks as he comes past behind it, and comes up again.
        const r = Math.min(LARGE, (WHEEL / 8) * (Math.hypot(...sub(over, shot.at)) / Math.max(1, Math.hypot(...sub(s.ride.at, shot.at))))), heads = faces(w, s, a, home), hangs: V3 = [over[0], over[1] - 0.75 - r, over[2]]
        const ducks = Soft.of(his, now).to('ducks', heads.some(([face, room]) => before(shot, hangs, r, face, room) || [0.25, 0.5, 0.75, 1].some((u) => before(shot, [foot[0] + (over[0] - foot[0]) * u ** 1.7, foot[1] + (over[1] - foot[1]) * Math.sin((u * Math.PI) / 2), foot[2] + (over[2] - foot[2]) * u ** 1.7], 0.15, face, room))) ? 1 : 0, GOES)
        const grown = smooth((t - T.twig) / T.up) * (1 - ducks), who = Int32Array.of(a.id.charCodeAt(1))
        if (grown < 0.03) continue
        const f = stands(door, grown), end = atIn(f, endOf(own)), there = smooth(grown * 1.6 - 0.6)
        all.push({ prop: TWIGS[own]!, at: Float32Array.from(sized(f, 1)), n: 1, who })
        if (!want || t < T.hangs || there < 0.03) continue
        const fell = 1 - Math.exp(-(t - T.hangs) * 6), seed = a.id.length, spin = 0.45 * Math.sin(now * 0.7 + seed) + 0.2 * Math.sin(now * 1.3 + seed * 2) + 2 * Math.PI * Math.exp(-(t - T.hangs) * 4), g: Frame = turned([end[0], end[1] - 0.25 - (r + 0.5) * fell * there, end[2]], from + Math.PI / 2 + 0.5 + spin, 0, 0.06 * Math.sin(now * 1.9 + seed))
        all.push({ prop: SLICE, at: Float32Array.from(sized(g, r * there)), n: 1, who })
        // (It is tied to the uppermost of its bark.)
        const hangs_ = sub(end, atIn(g, [0, r * there * 0.96, 0])), down = Math.hypot(...hangs_), y = mul(hangs_, 1 / down), x = unit(cross(y, g.z))
        all.push({ prop: STRING, at: Float32Array.of(...end, ...x, ...hangs_, ...cross(x, y)), n: 1, who })
      }
    },
  }
  site.actor(actor)
}
