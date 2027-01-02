import { add, cross, dirIn, dot, mix3, mul, Sink, smooth, stamp, turned, unit } from '../../deadwatch/ending/mesh'
import { lastSaid, say } from '../ride/moments'
import { backIn, onDome, type Back, type Dome } from '../hero/dome'
import type { HeroFrames } from '../hero'
import { landsIn } from '../hero/hats'
import { hops, lags } from '../hero/lags'
import { hatAt } from '../ride/hats'
import { clamp } from '../ride/tuning'
import { spun, toFrame } from '../ride/turns'
import { waterAt } from '../ride/water'
import type { Actor, Frame, Quat, Shot, Spot, State, Thought, V3, World } from '../types'
import { bubble, bubbleAt, toEye } from './bubble'
import { outNow } from './home/out'
import { nightLight, sleeps } from './story/asleep'
import { waitsFor } from './first/state'
import { asideOf, markOf, PULLS_UP, pullsUp, rollsUp, standsFast, type Mark } from './halt'
import { haltOf } from './next'
import { full as noRoom, HANGS, MOST, onTop, pileOf, seatsOf, stepPile, type Seat } from './pile'
import { stepUp, tallUp, type Does, type LiftPose } from './pose'
import { onTheWay } from './route'
import { topOf } from './tower'
import { wishLarge } from './wish'
import { hasTheWord, thinking } from './word'

// Who wants a lift. He stands by the road, dressed for where he is going, and waves. Whoever rolls by nearer than 5 m has him on top of all the hats, and of everybody who sits there already
// (pile.ts); whoever has looked at him and goes by a little farther off has him behind him, running, with his arms up. Up there he points: with his whole body along the road, turning in
// time before a crossing. The wrong way he sits backwards. There he gets off without waiting for you to stop, and stays for good. Whoever is left behind stands by the road again some
// minutes later, wherever that goes on (stops.ts).
//
//   site.actor(lift({ id: 'grandma', at: [3, 163, 0], to: 'coast.grandma', tall: 1.7, weight: 2, draw, want }))

export type { Does, LiftPose } from './pose'

export interface Lift {
  id: string
  /** Where he waits: x, z, and the way he looks. `y`: higher than the land. */
  at: readonly [x: number, z: number, yaw: number]
  y?: number
  /** Where he wants to go: the name of a spot (Site.spot), or a point. */
  to: string | V3
  /** So many metres from it he is there (default 9). */
  near?: number
  /** How much higher he makes the tower, and what he weighs (1 is a cone). */
  tall: number
  weight: number
  /** Those of one party belong together (the ducklings). Left out, he is one by himself. */
  party?: string
  /** He never has enough of falling off, and never stays behind: he comes after him on his own feet. */
  sticks?: boolean
  /** He looks along +x, his foot in the origin of the frame. `size` makes him larger or smaller than he is drawn. */
  draw(sink: Sink, pose: LiftPose): void
  size?: number
  /** On the hats he is so many times as large as on the ground (default 1): he becomes it as he jumps up, and is himself again as he gets off or falls. */
  small?: number
  /** So far behind the crown of the helmet he sits, in metres, away from the face as the picture has it. Who has this sits on whatever is under him as round as that is, a helmet, a hat or a back; left out, on a point on top of it. */
  behind?: number
  /** What the next one sits on, in his own frame: his back, his house, his skull (default: as high up as he is tall). */
  back?: Back
  /** So far he sinks into what he sits on, for his belly is soft, in metres (default 0); and so high that is over his soles: on what is pointed he sits down on it, a leg to each side. */
  sinks?: number
  belly?: number
  /** How far he leans with what he sits on, 1 all the way: a snail lies as a helmet slopes, a marmot stands upright on it (default 0). */
  clings?: number
  /** There is room over the mouse in every picture: the eye steps back only for what reaches higher than so many metres over his hats (default 0), and he keeps his place. */
  clear?: number
  /** Thrown off he has come down when he is slower than this, in metres a second (default 2.2). So slow is whoever flies straight up at the top of it as well, and he was on the ground from one tick to the next, four metres lower:
   * with 0 he comes down all the way. The island has it as it was. */
  rests?: number
  /** So many metres of what goes on where he gets off have to be seen (default `tall`): the eye stays as far away. */
  room?: number
  /** So far what is there reaches round the middle of his place, in metres (default as he is tall): the mouse pulls up just beside that (halt.ts). */
  reach?: number
  /** Half as wide as what one has to see of it (default a little less than half of how high it is): a beak, an ox from the side. */
  wide?: number
  /** He goes on from wherever he is down, and that is so many metres from the hats at the most (default 9). */
  hops?: number
  /** He lies there, in high grass: one looks at it from higher up. */
  lies?: boolean
  /** At night he does not sleep, and needs no lantern. */
  awake?: boolean
  /** The picture in his bubble, drawn flat round the origin, 1 m wide and high, looking along +z. */
  want?(sink: Sink): void
  /** Here one could take it for where he wants to be: any beach will do, one thinks. Then he gets the word, and says once more what he means. */
  almost?(s: State, w: World): boolean
  /** How high above his foot the bubble hangs (default `tall` + 1.1). */
  bubble?: number
  /** From so many metres one sees it (default 75): nearer where it would hang before something larger. By places/flips/box.ts. */
  thinks?: number
  /** Until he has been on the way once he stays where he is: in the water, on his wire, on top of six others. */
  rooted?: boolean
  /** Not yet: he sits in a box, or is in the middle of a hop. */
  ready?(me: LiftMe, s: State): boolean
  /** So much higher or lower than the mouse he may be, and jumps all the same (default 5 m). */
  leaps?: number
  /** Another way of getting on altogether. True: now. Left out: whoever passes near enough has him on top. */
  boards?(me: LiftMe, s: State, w: World, far: number): boolean
  /** Something of his own, each tick, wherever he is. While he waits he may walk about: write `me.at` and `me.yaw`. */
  step?(me: LiftMe, s: State, w: World): void
  heard?(me: LiftMe, s: State, w: World): void
  /** Where he stands or sits for good, if not at the edge of `near`; and the way he looks there. */
  stays?: readonly [x: number, z: number, yaw: number]
  /** What he wants to be in goes about by itself: where it is now, which way it looks, and whether it is on its feet. In place of `to` and `stays`. By places/ring/dummy.ts. */
  moves?(s: State): { at: V3; yaw: number; runs: boolean }
  /** What he sits or stands on where he waits by the road (stops.ts), and how high that is. */
  waits?: { high: number; draw(sink: Sink): void }
  /** So small that he waits on top of the sign: in the grass beside it nobody had seen him. */
  perches?: boolean
  /** Who has no goal gets off wherever he likes: where he stands in the next playtest. */
  again?(w: World): Spot | undefined
  /** What he does from then on, each tick, once he is there (isle/home). True: he goes where he likes, by himself. */
  lives?(me: LiftMe, s: State, w: World): boolean | void
}

/** What a passenger remembers: plain JSON. */
export interface LiftMe {
  does: Does
  since: number
  at: V3
  yaw: number
  v: V3
  w: V3
  q: Quat
  /** Where a hop began. */
  from: V3
  /** He climbs back up: over the wheel, and that begins so far from where it is by now. */
  climbs?: V3 | null
  /** His place among those who sit on the hats, from the bottom up; how high above the hats he is, how fast he comes down, and how he hangs over (pile.ts). */
  nth: number
  up?: number
  upV?: number
  sway?: [number, number]
  swayV?: [number, number]
  /** The ticks at which the mouse last looked at him, at which he first sat on top, and at which there was no room for him. */
  saw?: number
  rode?: number
  full?: number
  /** Where he got on, the last time. */
  on?: V3
  /** He has the word: the tag over the picture is about him (pile.ts). */
  word?: boolean
  /** The tick at which he said once more what he wants. */
  says?: number
  /** Since when he has been left behind or passed by, and where he waits since then. stops.ts */
  left?: number
  stop?: Stop | null
  /** 0 the way he wants to go, 1 the other way about, and for how many ticks it has been wrong. */
  wrong: number
  lost: number
  squash: number
  /** The ticks at which he fell lately, and how often in all. */
  falls: number[]
  down: number
  /** Nearly there: the mouse pulls up at his place (halt.ts). Until there is a way to roll in: how near he has come to it, and when. */
  mark?: Mark | null
  close?: { far: number; tick: number } | null
  /** Where he comes down there; and where the mouse stands meanwhile (halt.ts). */
  lands?: V3
  stood?: V3
  /** The way he turns there, if he has none of his own: so that one sees his face and the mouse's (halt.ts). */
  looks?: number
  /** The tick at which he was there and got off. */
  got?: number
  /** Another place was as good, and he has got off there: that is his from then on. By alp/folk/settle.ts. */
  found?: V3
  /** It was the autopilot that brought him. */
  auto?: boolean
  /** Something over the road has taken him off: he does not mind, and runs after him. */
  swept?: boolean
  /** He needs no lantern of his own: he lies with others. */
  dark?: boolean
  /** Whatever his own `step` wants to keep. */
  own?: unknown
}

/** Beside the road, the `n`th time, since that tick. */
export interface Stop { at: V3; yaw: number; n: number; tick: number }
export interface LiftActor extends Actor<LiftMe> { lift: Lift }

const part = new Sink()
/** Set down, and pressed together a little as he lands. */
function stampIn(s: Sink, one: Sink, f: Frame, size: number, squash: number): void {
  const k = Math.sin(squash * Math.PI) * 0.22
  stamp(s, one, f, [size * (1 + k * 0.6), size * (1 - k), size * (1 + k * 0.6)])
}

const T = {
  /** Nearer than this and slower than that he is on top; a little farther off he comes running, for so many seconds, if the mouse has looked at him: from so near, so long ago. */
  near: 5, fast: 13, calls: 9, comes: 3, looks: 45, looked: 600,
  /** The very first one he meets shows him how it goes: he cannot wait. */
  first: { near: 7, calls: 16 },
  /** Whoever never stays behind comes from farther off as well. */
  sticks: 14,
  sees: 30, waves: 110, hop: 0.46, leave: 0.62,
  /** Whoever has fallen climbs back in so many seconds, by the wheel, from so near; so much faster than it he runs up to it, and he tries that for so many seconds. */
  climb: 0.66, reach: 2.9, chases: 5.5, tries: 4,
  /** He sits so long where he fell; and climbs back up so long after the mouse and his hats, and one after the other. */
  sits: 0.75, back: 0.5, next: 9,
  /** So many falls in a minute are enough, for one a little sooner than for the other. */
  enough: 5, minute: 3600,
  /** And so far away the mouse may be by then: he still runs after him. */
  gives: 26,
  walks: 3.2, runs: 7.5, gone: 70,
}
const DT = 1 / 60
/** From so far off he looks at him and waves: from very far whoever has sat up there already, and was lost, or stands at the road because of him. */
const sees = (me: LiftMe): number => (me.rode === undefined && !me.stop ? T.sees : T.waves)
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Everybody on this map who wants a lift, by his name. */
const lists = new WeakMap<World, LiftActor[]>()
export const liftsOf = (w: World): readonly LiftActor[] => {
  let all = lists.get(w)
  if (!all) lists.set(w, all = w.actors.filter((a): a is LiftActor => 'lift' in a))
  return all
}
export const meOf = (s: State, id: string): LiftMe | undefined => s.cast[id] as LiftMe | undefined
/** Has he been brought where he wanted to be? Ask before you draw him there. */
export const brought = (s: State, id: string): boolean => meOf(s, id)?.does === 'there'
/** And only just now? Whoever is there from an earlier playtest was not: whoever makes a feast of it asks this, however late he wakes up. */
export const lately = (s: State, id: string, ticks = 900): boolean => { const got = meOf(s, id)?.got; return got !== undefined && s.tick - got < ticks }

/** Those who were brought there in an earlier playtest are there from the beginning. */
export function bringAll(w: World, s: State, ids: readonly string[]): void {
  for (const a of liftsOf(w)) {
    const { id, lift: l } = a
    const own = l.again?.(w), goal = own?.at ?? goalOf(w, l, s)
    if (!goal || !ids.includes(id)) continue
    const me = (s.cast[id] ??= a.begin(() => 0.5)) as LiftMe
    const stays = staysOf(l, s), [x, z] = stays ?? [goal[0], goal[2]]
    Object.assign(me, { does: 'there', at: [x, floorAt(w, [x, goal[1] + 1.5, z]), z], yaw: stays?.[2] ?? own?.yaw ?? me.yaw } satisfies Partial<LiftMe>)
  }
}

/** Who has been brought where he wanted to be within the last so many ticks, the latest of them: since when, and where he sits down. */
export function justThere(w: World, s: State, ticks: number): { id: string; since: number; at: V3; tall: number; /** Half as wide as it is. */ wide: number; lies?: boolean; /** The way he looks there. */ looks?: number; /** Which way that is open, if it goes about by itself. */ faces?: number; /** He is still on his hats, and the mouse pulls up there. */ mark?: Mark } | null {
  let last: ReturnType<typeof justThere> = null
  for (const { id, lift: l } of liftsOf(w)) {
    const me = meOf(s, id), mark = me?.does === 'rides' && me.mark ? me.mark : undefined, since = mark ? s.tick : me?.got
    if (!me || since === undefined || s.tick - since >= ticks || me.at[1] < -100 || (last && last.since >= since)) continue
    const stays = staysOf(l, s)
    last = { id, mark, lies: l.lies, tall: l.room ?? l.tall, wide: l.wide ?? Math.min(l.reach ?? 9, (l.room ?? l.tall) * 0.45), looks: stays?.[2] ?? me.looks, since, faces: l.moves?.(s).yaw, at: stays ? [stays[0], mark ? floorAt(w, [stays[0], (goalOf(w, l, s) ?? me.at)[1] + 1.5, stays[1]]) : me.at[1], stays[1]] : l.lives && me.does === 'there' ? me.from : l.lives && me.does === 'leaves' && me.lands ? me.lands : goalOf(w, l, s) ?? me.at }
  }
  return last
}

/** Somebody is where he wanted to be: seconds of it that are a feast (feasts.ts). The wheel stands still as long (HALT, eyes.ts). */
export const FEAST = 4
/** Seconds for which he looks round for whoever is lost (hero/act.ts). */
const LOOKS = 1.2
/** And so long he throws up his arms; and on the alp, where it is the most human thing in the whole game and no picture of a ride had caught it (an art director, 2027-01-01). */
const CHEERS = 1.4, LONGER = 2
/** Seconds since he got off, or null when that is over, or was in an earlier playtest. */
export function feastOf(me: LiftMe, s: State): number | null {
  const t = (s.tick - me.since) / 60
  return me.does === 'there' && me.got !== undefined && t < FEAST ? t : null
}
/** Where he goes back to, if nobody has taken him along: his place, or the last stop by the road. */
export const stopOf = (me: LiftMe, l: Lift, home: V3): V3 => (me.stop ? add(me.stop.at, [0, 1, 0], highAt(l)) : home)
/** From so far off he pulls up, whoever it is, if there is a way to roll in: past a mother duck at sixteen metres the tag had said 0 m, and nobody got off (a stranger, 2026-12-31). Every so many ticks he looks for one; and if there is
 * none, whoever sits up there goes the rest on foot, from this part of `Lift.near`, or as soon as he leaves again or has not come nearer for so many ticks. */
const PULLS = { from: 18, each: 6, off: 0.55, waits: 80 } as const
/** How high he waits there: the sign with BUS on it ends here (stops.ts). */
export const highAt = (l: Lift): number => (l.perches ? SIGN : l.waits?.high ?? 0)
const SIGN = 2.84

/** Seconds in which he becomes as small as he is up there, or as large as he is down here. */
const SHRINKS = 0.35
/** On the alp whoever gets off stays nearly as small as he was up there until he sits on something: in the air the snail had become as large as the basket she wanted to get to (two art directors, 2027-01-02). He is himself again as soon as he has something under him: seconds after he has sat down, from, to; and so much larger he may be before that. */
const GROWS = { from: 0.05, to: 0.6, meanwhile: 1.2 } as const
/** How large he is now, as a part of what he is on the ground. */
function sizeNow(me: LiftMe, l: Lift, s: State): number {
  const small = l.small ?? 1
  if (small === 1) return 1
  if (s.map === 'alp' && me.got !== undefined && (me.does === 'leaves' || me.does === 'there')) {
    const t = (s.tick - me.got) * DT, up = Math.min(1, small * GROWS.meanwhile)
    return small + (up - small) * smooth(t / T.leave) + (1 - up) * smooth((t - T.leave - GROWS.from) / (GROWS.to - GROWS.from))
  }
  if (me.does === 'rides') return small
  const u = smooth(((s.tick - me.since) * DT) / SHRINKS)
  if (me.does === 'hops') return 1 + (small - 1) * u
  return me.does === 'leaves' || me.does === 'flies' ? small + (1 - small) * u : 1
}

export const partyOf = (l: Lift): string => l.party ?? l.id
export const goalOf = (w: World, l: Lift, s: State): V3 | null => meOf(s, l.id)?.found ?? l.moves?.(s).at ?? (typeof l.to === 'string' ? w.spots[l.to]?.at ?? null : l.to)
const staysOf = (l: Lift, s: State): Lift['stays'] => { const now = l.moves?.(s); return now ? [now.at[0], now.at[2], now.yaw] : l.stays }
/** Has anybody ever sat on his hats, or been brought anywhere? */
const knows = (w: World, s: State): boolean => liftsOf(w).some(({ id }) => { const me = meOf(s, id); return !!me && (me.rode !== undefined || me.does === 'there') })
/** Is the mouse looking at him? */
function looks(w: World, s: State, me: LiftMe, tall: number): boolean {
  const { at, yaw } = s.ride
  return Math.cos(Math.atan2(at[2] - me.at[2], me.at[0] - at[0]) - yaw) > 0.45 && !w.solid.ray([at[0], at[1] + 3.2, at[2]], [me.at[0], me.at[1] + tall + 0.4, me.at[2]])
}
/** His place in the ring round the mouse, so that no two of them stand in one another. */
const round = (nth: number, far: number): [x: number, z: number] => [Math.cos(nth * 2.4 + 0.6) * far, Math.sin(nth * 2.4 + 0.6) * far]
/** On the alp they come one after the other: hedgehog, snail, hat and half an eggshell had been in the air together, and nobody saw who catches whom (two art directors, 2027-01-02). So nobody sets out for his head while another one is on his way there or has just set out from it, nor while a hat is, nor before it has sat there
 * for so many ticks (`settles`), nor while one lies before him that he can have within so many seconds (`soon`; so near he has it, `near`, and no farther round than `ahead`: on his way there he turns). */
const ONE = { settles: 21, leaves: 16, soon: 0.7, near: 2.3, ahead: 0.3 } as const
function crowded(w: World, s: State, me: LiftMe): boolean {
  if (!w.map.level) return false
  const hat = lastSaid(s, 'hat'), r = s.ride, v = Math.abs(r.v), way = r.v < 0 ? r.yaw + Math.PI : r.yaw
  if (hat && s.tick - hat.tick < landsIn(hat.what!) + ONE.settles) return true
  if (liftsOf(w).some((a) => { const o = meOf(s, a.id); return !!o && o !== me && (o.does === 'hops' || (o.does === 'leaves' && s.tick - o.since < ONE.leaves)) })) return true
  return !s.auto && w.hats.some((h) => {
    const laid = s.laid?.[h.hat], at = (!s.found.includes(h.hat) || (laid && !laid.near)) && hatAt(w, s, h)
    if (!at || Math.abs(at[1] - r.at[1]) > 5) return false
    const [x, z] = [at[0] - r.at[0], at[2] - r.at[2]], far = Math.hypot(x, z)
    return far < ONE.near || (far < ONE.near + v * ONE.soon && (x * Math.cos(way) - z * Math.sin(way)) / far > ONE.ahead)
  })
}
/** How many falls in a minute he puts up with. */
const enough = (l: Lift): number => (l.sticks ? Infinity : T.enough + ([...l.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 3))

export function lift(l: Lift): LiftActor {
  const home = (w: World): V3 => [l.at[0], (w.solid.under(l.at[0], 1e3, l.at[1])?.y ?? 0) + (l.y ?? 0), l.at[1]]
  const go = (me: LiftMe, s: State, does: Does): void => {
    me.does = does
    me.since = s.tick
  }
  const hop = (me: LiftMe, s: State, does: Does): void => {
    me.from = me.at
    go(me, s, does)
  }
  /** On top of whoever sits there already. */
  const board = (me: LiftMe, s: State, w: World): void => {
    me.nth = 1 + pileOf(w, s).reduce((n, o) => (o.me !== me && (o.me.does === 'rides' || o.me.does === 'hops') ? Math.max(n, o.me.nth) : n), -1)
    me.lost = me.wrong = 0
    me.rode ??= s.tick
    if (me.does === 'waits' || me.does === 'comes') me.on = me.at
    // Whoever climbs up again after a fall has it still.
    if (!['runs', 'sits', 'flies'].includes(me.does)) me.word = false
    me.left = undefined
    hop(me, s, 'hops')
  }
  const step = (me: LiftMe, s: State, w: World): void => {
    if (me.at[1] < -900) me.at = home(w)
    const t = (s.tick - me.since) * DT
    const r = s.ride
    const wheel = r.kind === 'wheel'
    me.squash = Math.max(0, me.squash - DT * 3.5)
    // Where he waits by the road he only waits.
    if (!(me.does === 'waits' && me.stop)) l.step?.(me, s, w)
    switch (me.does) {
      case 'waits': {
        const far = flat(r.at, me.at)
        if (far < sees(me)) me.yaw += turn(Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) - me.yaw) * 0.12
        else me.yaw += turn((me.stop?.yaw ?? l.at[2]) - me.yaw) * 0.04
        if (far < T.sees !== me.lost > 0) {
          me.lost = far < T.sees ? 1 : 0
          if (me.lost) say(s, 'lift-calls', 1, me.at, 1, l.id)
        }
        if (far < T.looks && (s.tick + l.id.length) % 6 === 0 && looks(w, s, me, l.tall)) {
          me.saw = s.tick
          if (far < T.sees) me.left ??= s.tick
        }
        // Somebody new has one of them first, and brings him (isle/first); only a duckling asks nobody.
        if (!wheel || s.fall || s.held || (l.ready && !l.ready(me, s)) || (!l.moves && !l.sticks && waitsFor(s, 'brought'))) return
        // At the road everybody gets on in the same way.
        const boards = me.stop ? undefined : l.boards
        let now = !!boards?.(me, s, w, far)
        if (!boards) {
          if (far > T.first.calls) return
          const reach = knows(w, s) ? T : T.first
          now = far < reach.near && Math.abs(r.v) < T.fast
          if ((!now && (far > (l.sticks ? Math.max(T.sticks, reach.calls) : reach.calls) || me.saw === undefined || s.tick - me.saw > T.looked)) || Math.abs(r.at[1] - me.at[1]) > (l.leaps ?? 5)) return
        } else if (!now) return
        me.falls = []
        if (pileOf(w, s).length >= MOST) {
          if (s.tick - (me.full ?? -1e6) < 60 * 12) return
          me.full = s.tick
          return say(s, 'lift-full', 2, me.at, 1, l.id)
        }
        // He stays where he is until it is his turn: running along meanwhile he was between the two of them and whoever looks.
        if (crowded(w, s, me)) return
        if (now) return board(me, s, w)
        say(s, 'lift-comes', 2, me.at, 1, l.id)
        return go(me, s, 'comes')
      }
      case 'comes': {
        // On his own feet, as fast as he has to be. While the mouse lies there himself he waits beside him.
        const far = flat(r.at, me.at)
        const full = pileOf(w, s).length >= MOST
        if (!wheel || s.held || far > 40 || full) {
          // A duckling does not let him go any more.
          return l.sticks && !full ? go(me, s, 'runs') : stays(me, s)
        }
        if (!s.fall && t > 0.4 && (t > T.comes || far < 4.4) && !crowded(w, s, me)) return board(me, s, w)
        return walk(me, w, r.at, far > 2.6 ? Math.min(20, Math.abs(r.v) + 4.5) : 0)
      }
      case 'hops': {
        if (me.climbs) {
          // First onto the wheel, a moment's rest, and then up over all of them: "the dummy is suddenly on my head again" (a stranger, 2026-12-31). He goes along with it, however fast that rolls.
          const u = Math.min(1, t / T.climb), [x, , z] = me.climbs, rim: V3 = [r.at[0] + x * 0.38, r.at[1] + 1.7, r.at[2] + z * 0.38], seat = seatsOf(w, s).get(l.id)?.o ?? rim
          const [a, b, k, arc] = u < 0.4 ? [add(r.at, me.climbs), rim, u / 0.4, 0.5] as const : [rim, seat, Math.max(0, (u - 0.5) / 0.5), 0.7] as const
          me.at = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + arc * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]
          if (u < 1 && !s.fall) return
          me.climbs = null
          me.from = me.at
          if (s.fall) return thrown(me, s)
          return sits(me, s, w, me.at)
        }
        // The top moves on while he is in the air: he comes down where it is by then.
        const u = Math.min(1, t / T.hop)
        const to = seatsOf(w, s).get(l.id)?.o ?? me.at
        const high = 1.1 + Math.max(0, to[1] - me.from[1]) * 0.12
        me.at = [me.from[0] + (to[0] - me.from[0]) * u, me.from[1] + (to[1] - me.from[1]) * u + high * 4 * u * (1 - u), me.from[2] + (to[2] - me.from[2]) * u]
        if (u < 1) return
        if (s.fall) return thrown(me, s)
        if (r.kind === 'wheel') r.leanV += (me.from[0] - to[0]) * Math.sin(r.yaw) * -0.03 * l.weight
        return sits(me, s, w, to)
      }
      case 'rides': {
        if (s.fall) return thrown(me, s)
        me.at = seatsOf(w, s).get(l.id)?.o ?? me.at
        if (s.stays) return void (me.yaw = turn(me.yaw + turn(Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) - me.yaw) * 0.12))
        const goal = goalOf(w, l, s), near = l.near ?? 9
        if (!goal) return
        const off = (): void => {
          say(s, 'lift-there', 4, me.at, 1, l.id)
          me.mark = me.close = null
          me.got = s.tick
          me.stood = undefined
          hop(me, s, 'leaves')
          me.lands = landing(me, w, s)
        }
        // Whatever else has got hold of him has him.
        if (me.mark && s.held !== PULLS_UP) me.mark = null
        if (me.mark) {
          if (rollsUp(s, me.mark)) return off()
        // One after the other, and nobody gets off inside the mountain on top of which he wants to be.
        } else if (flat(r.at, goal) < Math.max(near, PULLS.from) && Math.abs(r.at[1] - goal[1]) < 16 && !s.held && !s.rail && !liftsOf(w).some((a) => { const o = meOf(s, a.id); return o?.does === 'leaves' && s.tick - o.since < 16 })) {
          const stays = staysOf(l, s), far = flat(r.at, goal)
          if (!me.close || far < me.close.far - 0.1) me.close = { far, tick: s.tick }
          // He stands already, for somebody else has just got off here.
          const stands = !!s.auto || !!justThere(w, s, FEAST * 60)
          if (!stands && s.tick % PULLS.each === 0) me.mark = pullsUp(w, s, stays ? [stays[0], goal[1], stays[1]] : goal, l.reach ?? l.tall * 0.42, l.room ?? l.tall, stays?.[2], !!l.moves)
          if (me.mark) {
            s.held = PULLS_UP
            me.looks = stays ? undefined : asideOf(w, goal, markOf(me.mark))
          // Not from here: a little nearer, or once more when he is back from what he has bumped into. The cake had got off fourteen metres from its table because there was a bench in the way, and the two of them were no picture (a stranger, 2026-12-31).
          } else if (far < near && (stands || far < near * PULLS.off || s.tick - me.close.tick > PULLS.waits || (far > near * 0.9 && far > me.close.far + 0.5))) return off()
        } else me.close = null
        if (s.tick % 6) return
        if (me.word && s.aim?.id === l.id) return aim(me, s, s.aim.to)
        // The others look where it goes.
        me.lost = me.wrong = 0
        me.yaw = turn(me.yaw + Math.max(-0.42, Math.min(0.42, turn(r.yaw - me.yaw) * 0.5)))
        return
      }
      case 'flies': {
        fly(me, w)
        if (Math.hypot(...me.v) > (l.rests ?? 2.2) && t < 5) return
        me.at = [me.at[0], floorAt(w, me.at), me.at[2]]
        me.squash = 1
        return go(me, s, 'sits')
      }
      case 'sits': {
        if (t < T.sits) return
        if (me.swept) {
          me.swept = undefined
          return go(me, s, 'comes')
        }
        // The very first one puts up with everything: somebody who has never ridden falls more often than that.
        if (me.falls.length >= enough(l) && !(l.moves && waitsFor(s, 'brought'))) {
          say(s, 'lift-cross', 3, me.at, 1, l.id)
          return go(me, s, 'cross')
        }
        return go(me, s, 'runs')
      }
      case 'runs': {
        const to = r.at, far = flat(me.at, to), v = Math.abs(r.v)
        // Last of all: when the mouse is up again and has his hats back.
        const up = lastSaid(s, 'up')?.tick ?? 0, ready = !s.fall && s.tick - up >= T.back / DT && !s.held
        // To one side of the wheel: there one sees him climb.
        const side = (me.nth % 2 ? 1 : -1) * 1.9, back = 0.4 + 0.5 * Math.floor(me.nth / 2), dx = Math.sin(r.yaw) * side - Math.cos(r.yaw) * back, dz = Math.cos(r.yaw) * side + Math.sin(r.yaw) * back
        // Out of sight he comes in from behind whoever looks, on his own feet; and then after the wheel, which does not wait for him.
        if (ready && (far > T.gives || Math.abs(me.at[1] - to[1]) > 7)) me.at = behind(w, s, me.nth) ?? me.at
        walk(me, w, [to[0] + dx, to[1], to[2] + dz], ready ? Math.max(T.runs, Math.min(21, v + T.chases)) : T.runs)
        if (!ready) return
        const near = flat(me.at, to) < T.reach && Math.abs(me.at[1] - to[1]) < 3
        if (!near && Math.min(t, (s.tick - up) * DT) < (l.sticks ? 2 : 1) * T.tries) return
        // The lowest one first; but nobody waits for ever for somebody who does not come.
        for (const o of pileOf(w, s)) if (o.me !== me && ((o.me.does === 'hops' && s.tick - o.me.since < T.next) || (o.me.nth < me.nth && ['runs', 'sits', 'flies'].includes(o.me.does) && t < 4))) return
        // Whoever does not get to him has got hold of the wheel all the same.
        say(s, 'lift-climbs', 2, me.at, 1, l.id)
        me.climbs = near ? [me.at[0] - to[0], Math.max(-1, Math.min(1, me.at[1] - to[1])), me.at[2] - to[2]] : [dx, 0, dz]
        return board(me, s, w)
      }
      case 'leaves': {
        const stays = staysOf(l, s), u = Math.min(1, t / T.leave), [x, y, z] = (me.lands = l.moves || !me.lands ? landing(me, w, s) : me.lands)
        me.at = [me.from[0] + (x - me.from[0]) * u, me.from[1] + (y - me.from[1]) * u + 1.4 * 4 * u * (1 - u), me.from[2] + (z - me.from[2]) * u]
        me.yaw += turn((stays?.[2] ?? me.looks ?? Math.atan2(me.from[2] - z, x - me.from[0])) - me.yaw) * 0.2
        if (u < 1) return
        me.squash = 1
        me.wrong = 0
        // From where he is down now: the jelly had set out from the air over the hats (2026-12-31).
        me.from = me.at
        me.auto = !!s.auto
        go(me, s, 'there')
        // All that a hat has goes to a person (welcome.ts).
        say(s, 'lift-home', 5, me.at, 1, l.id)
        if (!s.fall && !s.auto && !s.held) s.act = { kind: 'cheer', tick: s.tick }
        return
      }
      case 'there': {
        // He has cheered.
        if (s.act?.kind === 'cheer' && s.act.tick === me.since && t > (w.map.level ? LONGER : CHEERS)) s.act = null
        // Whom the autopilot has brought wants to go again one day: it rolls for hours.
        if (me.auto && s.auto && t > 200 && flat(me.at, r.at) > 160 && flat(home(w), r.at) > 90) {
          Object.assign(me, { at: home(w), falls: [], auto: false })
          return go(me, s, 'waits')
        }
        // Everybody comes together somewhere (games/alp). Who is far off and out of sight is there already.
        const called = s.called?.[l.id]
        if (called) {
          if (flat(me.at, called.at) > 30 && flat(me.at, r.at) > 60) me.at = called.at
          if (flat(me.at, called.at) > 0.3) return walk(me, w, called.at, T.walks)
          me.v = [0, 0, 0]
          return void (me.yaw += turn(called.yaw - me.yaw) * 0.08)
        }
        if (l.lives?.(me, s, w)) return
        // He is in it, and it takes him along on its feet.
        const goes = l.moves?.(s)
        if (goes && (goes.runs || Math.abs(goes.at[1] - me.at[1]) > 0.3) && flat(me.at, goes.at) < 1.2) return void Object.assign(me, { at: goes.at, yaw: goes.yaw, v: [0, 0, 0] })
        const goal = goalOf(w, l, s), stays = staysOf(l, s)
        const [x, z, yaw] = stays ?? [goal?.[0] ?? me.at[0], goal?.[2] ?? me.at[2], me.yaw]
        const rest: V3 = stays || !l.party || !me.nth ? [x, me.at[1], z] : add([x, me.at[1], z], [Math.cos(me.nth * 2.4), 0, Math.sin(me.nth * 2.4)], 1.4)
        if (flat(me.at, rest) > 0.4) return walk(me, w, rest, T.walks)
        me.v = [0, 0, 0]
        if (stays) me.yaw += turn(yaw - me.yaw) * 0.08
        return
      }
      case 'cross': {
        me.yaw += turn(Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) - me.yaw) * 0.2
        // He has said what he thinks of it. If the mouse is still there he comes along all the same.
        if (t > 1.5) after(me, s, w, T.gives) ? go(me, s, 'comes') : stays(me, s)
        return
      }
      case 'walks': {
        if (t > LOOKS && s.act?.kind === 'where' && s.act.tick === me.since) s.act = null
        // Whoever has turned round for him has him.
        if (t > 0.5 && after(me, s, w, T.calls)) return go(me, s, 'comes')
        const to = stopOf(me, l, home(w))
        const there = flat(me.at, to) < 1
        if (there || (flat(me.at, r.at) > T.gone && t > 4)) {
          me.at = to
          me.falls = []
          return go(me, s, 'waits')
        }
        walk(me, w, onTheWay(w, me.at, to, 6), T.walks)
      }
    }
  }

  /** He is left behind. Whoever had sat up there calls after him once: "the arrow took the green cube off my head while the picture swung round, and nobody ever said a word about it. The first thing in this game that made me
   * sad" (a stranger, 2026-12-31). For whoever turns the mouse's head: moment `lift-lost`, there where he stands. */
  function stays(me: LiftMe, s: State): void {
    me.left = s.tick
    if (me.rode !== undefined) {
      say(s, 'lift-lost', 3, me.at, 1, l.id)
      // Where is he? He looks to both sides, and rolls on.
      if (!s.act && !s.fall && !s.held && !s.auto && s.ride.kind === 'wheel') s.act = { kind: 'where', tick: s.tick }
    }
    go(me, s, 'walks')
  }
  /** Can he still run after him? And then it all begins anew. */
  function after(me: LiftMe, s: State, w: World, reach: number): boolean {
    if (s.ride.kind !== 'wheel' || s.held || flat(s.ride.at, me.at) > reach || Math.abs(s.ride.at[1] - me.at[1]) > 8 || pileOf(w, s).length >= MOST) return false
    me.falls = []
    return true
  }
  /** Where he comes down when he gets off: in his place, but only as far as somebody can jump; the rest he walks. */
  function landing(me: LiftMe, w: World, s: State): V3 {
    const goal = goalOf(w, l, s) ?? me.at, stays = staysOf(l, s)
    const to: V3 = stays ? [stays[0], 0, stays[1]] : l.party && me.nth ? add(goal, [Math.cos(me.nth * 2.4), 0, Math.sin(me.nth * 2.4)], 1.4) : goal
    const d = flat(me.from, to), k = Math.min(1, (l.hops ?? 9) / (d || 1)), x = me.from[0] + (to[0] - me.from[0]) * k, z = me.from[2] + (to[2] - me.from[2]) * k
    // Into his box, and not onto the lid of it: from up there he had come down on that.
    return [x, floorAt(w, [x, stays && d * (1 - k) < 3 ? goal[1] + 1.5 : me.from[1] + 1, z]), z]
  }
  /** Up there: on whoever sits there already. */
  function sits(me: LiftMe, s: State, w: World, to: V3): void {
    me.squash = 1
    Object.assign(me, { up: 0, upV: 0, sway: [0, 0], swayV: [0, 0] } satisfies Partial<LiftMe>)
    for (const o of pileOf(w, s)) if (o.me.does === 'rides' && o.me.nth < me.nth) me.up = (o.me.up ?? 0) + stepUp(o.a.lift)
    go(me, s, 'rides')
    say(s, me.falls.length ? 'lift-back' : 'lift-on', me.falls.length ? 1 : 3, to, l.weight, l.id)
  }
  function thrown(me: LiftMe, s: State): void {
    // Each in another direction, but not so far that one does not see them all come down round him: from up there they had flown right out of the picture.
    const him = s.fall?.him ?? { at: s.ride.at, v: [0, 0, 0] as V3 }, side = Math.sin(me.nth * 2.1 + s.tick), up = 4.5 + me.nth * 0.5
    const t = (up + Math.sqrt(up * up + 44 * Math.max(0.5, me.at[1] - him.at[1] + 0.6))) / 22, [dx, dz] = round(me.nth, 2.6 + (me.nth % 3) * 0.8)
    me.v = [(him.at[0] + him.v[0] * t * 0.55 + dx - me.at[0]) / t, up, (him.at[2] + him.v[2] * t * 0.55 + dz - me.at[2]) / t]
    me.w = [side * 5, 2, 5]
    me.q = [0, 0, 0, 1]
    me.falls = [...me.falls.filter((f) => s.tick - f < T.minute), s.tick]
    me.down++
    me.mark = null
    say(s, 'lift-falls', 1, me.at, 1, l.id)
    go(me, s, 'flies')
  }
  /** Turns to where it goes on, and knows when it is the wrong way. */
  function aim(me: LiftMe, s: State, p: V3): void {
    const r = s.ride
    const want = Math.atan2(r.at[2] - p[2], p[0] - r.at[0])
    const against = Math.abs(r.v) > 2 && Math.cos(want - (r.v < 0 ? r.yaw + Math.PI : r.yaw)) < -0.25
    const was = me.wrong > 0
    me.lost = against ? Math.min(130, me.lost + 6) : Math.max(0, me.lost - 12)
    const wrong = me.lost > 100 || (was && me.lost > 0)
    if (wrong !== was) say(s, wrong ? 'lift-wrong' : 'lift-right', 2, me.at, 1, l.id)
    me.wrong = wrong ? Math.min(1, me.wrong + 0.34) : 0
    // The wrong way he sits backwards and watches the road go; else he turns to it a little ahead of time.
    const to = wrong ? r.yaw + Math.PI : want
    me.yaw = turn(me.yaw + Math.max(-0.42, Math.min(0.42, turn(to - me.yaw) * 0.5)))
  }

  return {
    id: l.id, lift: l, at: [l.at[0], 0, l.at[1]],
    // He has to be awake wherever he is taken. Asleep on his feet he costs nothing.
    wakes: 1e4, seen: 1e4,
    begin: () => ({ does: 'waits', since: 0, at: [l.at[0], -1e3, l.at[1]], yaw: l.at[2], v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], from: [0, 0, 0],
      nth: 0, up: 0, upV: 0, sway: [0, 0], swayV: [0, 0], wrong: 0, lost: 0, squash: 0, falls: [], down: 0 }),
    step(me, s, w) {
      step(me, s, w)
      if (liftsOf(w).at(-1)?.id !== l.id) return
      stepPile(w, s)
      // Whoever had him pull up is not up there any more.
      if (s.held === PULLS_UP && !liftsOf(w).some((a) => { const o = meOf(s, a.id); return o?.does === 'rides' && !!o.mark })) s.held = null
      const there = justThere(w, s, haltOf(s)), his = there && !there.mark ? meOf(s, there.id)! : null
      if (his) his.stood = standsFast(s, his.stood)
    },
    where: (me) => me.at,
    lure: (me, s, w) => (me.does === 'waits' && me.at[1] > -900 && pileOf(w, s).length < MOST ? me.at : null),
    // Whoever falls on her while she stands or sits there is caught, if she is big enough for that.
    lap: (me) => (l.tall < 1.2 ? null : me.does === 'waits' || me.does === 'there' ? [me.at[0], me.at[1] + (me.does === 'there' ? 1.25 : l.tall * 0.62), me.at[2]] : null),
    heard(me, s, w) {
      if (me.does === 'waits') say(s, 'lift-calls', 2, me.at, 1, l.id)
      l.heard?.(me, s, w)
    },
    thinks: (me, s, shot, w) => wish(w, l.id, l, me, s, shot),
    draw(me, sink, s, shot, w) { if (me.does !== 'rides' && !(me.climbs && !s.fall) && !(me.does === 'there' && outNow(s, l.id))) show(w, l, me, drawnAt(me, s), sink, s, shot) },
  }

  /** In the air between the ground and the seat the picture has (seatIn). */
  function drawnAt(me: LiftMe, s: State): V3 {
    const shift = l.behind ? faces.get(s)?.shifts.get(l.id) : undefined, u = (s.tick - me.since) * DT
    return !shift ? me.at : me.does === 'hops' ? add(me.at, shift, smooth(u / T.hop)) : me.does === 'leaves' || me.does === 'flies' ? add(me.at, shift, 1 - smooth(u / T.hop)) : me.at
  }
  function fly(me: LiftMe, w: World): void {
    me.v = [me.v[0], me.v[1] - 22 * DT, me.v[2]]
    me.at = add(me.at, me.v, DT)
    me.q = spun(me.q, me.w, DT)
    const y = floorAt(w, [me.at[0], me.at[1] + 0.6, me.at[2]])
    if (me.at[1] > y) return
    me.at = [me.at[0], y, me.at[2]]
    me.v = me.v[1] < -3.5 ? [me.v[0] * 0.55, me.v[1] * -0.42, me.v[2] * 0.55] : [0, 0, 0]
    me.w = mul(me.w, 0.6)
  }
}

/**
 * Something hangs over the road, and whoever reaches higher than `y` stays there: he flies off backwards over whoever sat behind his back, sits on the road for a moment, and comes running after him. How many it were.
 * For places/ring/bar.ts.
 */
export function sweeps(w: World, s: State, y: number): number {
  const seats = seatsOf(w, s), v = s.ride.v, [x, z] = [Math.cos(s.ride.yaw), -Math.sin(s.ride.yaw)]
  let n = 0
  for (const { a, me } of pileOf(w, s)) {
    const seat = seats.get(a.id)
    // Whoever sits on somebody who is gone is gone as well.
    if (me.does !== 'rides' || !seat || (!n && seat.o[1] + tallUp(a.lift) * 0.8 < y)) continue
    const aside = (n % 2 ? 1 : -1) * (1.1 + 0.5 * n), back = -v * 0.16
    Object.assign(me, { does: 'flies', since: s.tick, swept: true, mark: null, v: [x * back - z * aside, 4.6 + 0.9 * n, z * back + x * aside], w: [aside * 1.6, 1.5, Math.sign(v || 1) * 5], q: [0, 0, 0, 1] } satisfies Partial<LiftMe>)
    say(s, 'lift-falls', 1, me.at, 1, a.id)
    n++
  }
  return n
}

/** On the ground behind whoever looks at him, a little to one side; null: there is none. */
function behind(w: World, s: State, nth: number): V3 | null {
  const { at, yaw } = s.ride
  for (const [back, side] of [[11, nth % 2 ? 4 : -4], [11, 0], [7, nth % 2 ? 6 : -6], [6, 0]] as const) {
    const p: V3 = [at[0] - Math.cos(yaw) * back + Math.sin(yaw) * side, at[1] + 2.5, at[2] + Math.sin(yaw) * back + Math.cos(yaw) * side], y = floorAt(w, p)
    if (Math.abs(y - at[1]) < 3) return [p[0], y, p[2]]
  }
  return null
}

const floorAt = (w: World, p: V3): number => {
  const y = w.solid.under(p[0], p[1] + 0.3, p[2])?.y ?? p[1]
  const water = waterAt(w, p[0], p[2])
  return water === null ? y : Math.max(y, water - 0.5)
}

function walk(me: LiftMe, w: World, to: V3, speed: number): void {
  const [dx, dz] = [to[0] - me.at[0], to[2] - me.at[2]]
  const d = Math.hypot(dx, dz)
  if (d < 0.05) return
  me.yaw += turn(Math.atan2(-dz, dx) - me.yaw) * 0.2
  const k = (Math.min(speed, d / DT) * DT) / d
  const [x, z] = [me.at[0] + dx * k, me.at[2] + dz * k]
  const y = floorAt(w, [x, me.at[1] + 1.2, z])
  me.at = [x, me.at[1] + Math.max(-0.2, Math.min(0.2, y - me.at[1])), z]
  me.v = [dx * k / DT, 0, dz * k / DT]
}

/** Those who had stayed behind (State.stays) are his again: from there they hop back onto his hats, all of them together. */
export function comeBack(w: World, s: State): void {
  if (!s.stays) return
  for (const { me } of pileOf(w, s)) if (me.does === 'rides') Object.assign(me, { does: 'hops', since: s.tick, from: me.at } satisfies Partial<LiftMe>)
  s.stays = null
}

/** His face turns about under his helmet as the picture has it, and nobody sits before it (Lift.behind): which way it looked in the picture before, and how far from his seat of the rules each of them sits in the picture therefore. Whoever
 * is in the air comes down there and sets out from there: thrown off as he hangs over, somebody had been two metres away from one tick to the next. */
const faces = new WeakMap<State, { ahead: V3; shifts: Map<string, V3> }>()
/** What is under somebody: how round it is, which way is up there, how far behind its highest point he sits (a hat is high over his face: there, in the middle); and is it a hat? */
interface Under { dome: Dome; y: V3; behind: number; hat?: boolean }
/** Rounder than the first number on top, as the radius there in metres, and his feet go down beside it; from the second on he sits on his belly altogether. */
const POINTED = [0.5, 0.28] as const
/** A hat that is pointed is slimmer below its point than the egg that stands for it, by so much of that: there his feet and hands hold on to it, and not to the air beside it (a stranger, 2027-01-02). */
const GRIPS = 0.22
/** Where somebody sits on that, which way is up for him there, and how round it is under him. */
function seated(s: State, { dome, y, behind, hat }: Under, rule: Seat, me: LiftMe, l: Lift, ahead: V3): { top: Seat; up: V3; dome: Dome } {
  // On the helmet halfway between its crown and its highest point, for he would like to keep upright; on a hat or a back in the middle of it: on a crown that is flat he had sat on its edge as soon as it leaned.
  const by = hat || !behind ? y : unit(add(y, [0, 1, 0])), from = add(add(dome.o, ahead, -behind), by, -2), on = onDome(dome, from, by) ?? { at: add(dome.o, dome.y), up: unit(dome.y) }, [a, b] = me.sway ?? [0, 0], hung = lags(s, l.id, s.hats.length + me.nth, y, rule, [a * HANGS, b * HANGS])
  const pointed = l.belly ? clamp((POINTED[0] - dot(dome.x, dome.x) / Math.hypot(...dome.y)) / (POINTED[0] - POINTED[1])) : 0, low = (l.sinks ?? 0) + (l.belly ?? 0) * pointed, k = 1 - (hat ? GRIPS * pointed : 0)
  return { top: { ...rule, y: hung, o: add(add(on.at, hung, rule.gap + hops(s, s.hats.length + me.nth)), on.up, -low) }, up: on.up, dome: { ...dome, x: mul(dome.x, k), z: mul(dome.z, k) } }
}

/** Those who sit on top of his hats, drawn with him: `top` is the point where the last hat ends in the picture, `lid` the crown of his helmet there, and `seat` what is round on top of it all. */
export function riders(sink: Sink, w: World, s: State, shot: Shot, top: V3, { lid, seat }: Pick<HeroFrames, 'lid' | 'seat'> = {}): void {
  if (!s.rider || s.fall) return
  const by: V3 = s.stays ? [0, 0, 0] : add(top, topOf(s).o, -1), seats = seatsOf(w, s), drawn = new Map<string, Frame>(), shifts = new Map<string, V3>(), ahead: V3 = lid ? unit([lid.x[0], 0, lid.x[2]]) : [1, 0, 0]
  if (lid) faces.set(s, { ahead, shifts })
  let under: Under | null = seat && !s.stays ? { dome: seat, y: s.hats.length ? unit(seat.y) : topOf(s).y, behind: s.hats.length ? 0 : 1, hat: !!s.hats.length } : null
  for (const { a, me } of pileOf(w, s)) {
    const l = a.lift, rule = seats.get(a.id)
    if (!rule) continue
    const on = under && l.behind !== undefined ? seated(s, { ...under, behind: under.behind * l.behind }, rule, me, l, ahead) : null, f = on?.top ?? { ...rule, o: add(rule.o, by) }, shift = add(f.o, rule.o, -1)
    shifts.set(a.id, shift)
    // Whoever climbs back up belongs to him already: by himself he had been left out half of the way, for he comes past between the eye and the mouse (draw/way.ts).
    if (me.climbs) show(w, l, me, l.behind ? add(me.at, shift, smooth(((s.tick - me.since) * DT) / T.climb)) : me.at, sink, s, shot)
    let back: Dome | null = null
    if (me.does === 'rides') {
      drawn.set(a.id, f)
      back = show(w, l, me, f.o, sink, s, shot, f, on && under && rule.gap < OFF ? { dome: on.dome, up: on.up } : null)
    }
    // In the air he counts as sitting: whoever comes after him sits on him.
    under = on && under && { dome: back ?? { ...under.dome, o: add(under.dome.o, f.y, stepUp(l)) }, y: f.y, behind: 0 }
  }
  if (s.stays) return
  wishLarge(sink, w, s, shot, drawn)
}
/** In a jump: so far he leans, as a part of upright, and so much longer and slimmer he is at both ends of it. */
const FLIES = { leans: 0.85, long: 0.2 } as const
/** So many metres over it he has nothing under him any more. */
const OFF = 0.12

/** Up there he shows what he wants when he says it once more: so far it has popped up, 0 to 1. (As he gets on it is large, and becomes the tag: wish.ts.) */
const shows = (me: LiftMe, s: State): number => {
  const t = (s.tick - (me.says ?? -1e6)) * DT
  return me.does === 'rides' && t < 2.2 ? clamp(Math.min(t * 5, (2.2 - t) * 4)) : 0
}
/** And while he waits, from so far away. */
const calls = (l: Lift, far: number): number => (far > (l.thinks ?? 75) ? 0 : clamp((75 - far) / 12))
const NO_ROOM = 150
const overHim = (l: Lift, at: V3): V3 => add(at, [0, 1, 0], l.bubble ?? l.tall + 0.5)
/** On top of a tower there is no room over him in the picture: there it stands beside his head. */
const besideHim = (l: Lift, at: V3, shot: Shot): V3 => add(add(at, [0, 1, 0], l.tall * 0.3), toEye(at, shot).x, 1.5)
/** What he wants shows while he waits, and once more when he has got on: if nobody else has the word (word.ts). */
function wish(w: World, id: string, l: Lift, me: LiftMe, s: State, shot: Shot): Thought | null {
  const { at } = me, rides = me.does === 'rides'
  if (!l.want || at[1] < -100 || (!rides && me.does !== 'waits') || (!rides && sleeps(s, flat(s.ride.at, at)) > 0.5)) return null
  const much = rides ? (s.fall ? 0 : shows(me, s)) : calls(l, Math.hypot(at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2]))
  return much > 0.02 ? { who: id, at: rides ? besideHim(l, at, shot) : overHim(l, at), much, first: rides } : null
}
/** Where somebody has a bubble over his head now, and whoever sits on his hats: nothing that is written over the picture lies on one of them. */
export function wishesAt(w: World, s: State, shot: Shot): { at: V3; r: number }[] {
  const word = thinking(w, s, shot), them = pileOf(w, s).filter(({ me, a }) => onTop(me) && word?.who !== a.id)
  return [...them.map(({ me, a: { lift: l } }) => ({ at: add(me.at, [0, 1, 0], tallUp(l) * 0.5), r: Math.max(0.8, tallUp(l) * 0.62) })), ...(word ? [bubbleAt(word.at, shot)] : [])]
}

/** So far he leans towards where it goes, in radians; and on a hat on the alp, or on somebody's back, where there is less under him than a helmet: with all of it he had hung over the edge of the crown. */
const LEANS = 0.4, ON_A_CROWN = 0.16
/** A point as somebody sees it who stands in that frame and is drawn `size` times as large. */
const inFrame = ({ o, x, y, z }: Frame, p: V3, size: number): V3 => {
  const d = add(p, o, -1), along = (v: V3): number => (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / size
  return [along(x), along(y), along(z)]
}
/** What is round, as somebody has it under him who stands in that frame; and out of it again. */
const domeOut = (f: Frame, d: Dome, size: number): Dome => { const way = (v: V3): V3 => mul(dirIn(f, v), size); return { o: add(f.o, way(d.o)), x: way(d.x), y: way(d.y), z: way(d.z) } }
const domeIn = (f: Frame, d: Dome, size: number): Dome => { const way = (v: V3): V3 => inFrame({ ...f, o: [0, 0, 0] }, v, size); return { o: inFrame(f, d.o, size), x: way(d.x), y: way(d.y), z: way(d.z) } }
/** Which way the mouse's face looks, to the left of whoever sits over it; and how far he still has to go. */
const looksTo = (f: Frame, ahead?: V3): number | undefined => ahead && Math.atan2(-dot(ahead, f.z), dot(ahead, f.x))
function leftTo(w: World, l: Lift, s: State): number | undefined { const goal = goalOf(w, l, s); return goal ? flat(s.ride.at, goal) : undefined }
/** Draws him, and says what is round on top of him for the next one, if he has sat there. */
function show(w: World, l: Lift, me: LiftMe, at: V3, sink: Sink, s: State, shot: Shot, top: Frame | null = null, round: { dome: Dome; up: V3 } | null = null): Dome | null {
  const far = Math.hypot(at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2])
  if (far > 260 || at[1] < -900) return null
  const r = s.ride
  const near = flat(r.at, at)
  const t = (s.tick - me.since) * DT
  const much = sizeNow(me, l, s), tall = l.tall * much, size = (l.size ?? 1) * much
  const spin = me.does === 'flies'
  const base = turned([0, 0, 0], me.yaw)
  // On top he goes with the tower: its way up is his.
  let f: Frame = { ...base, o: at }
  if (top) {
    const y = round && l.clings ? unit(mix3(top.y, round.up, l.clings)) : top.y
    const d = base.x[0] * y[0] + base.x[1] * y[1] + base.x[2] * y[2]
    const x = add(base.x, y, -d)
    const n = Math.hypot(...x) || 1
    const ahead = mul(x, 1 / n)
    f = { o: at, x: ahead, y, z: [ahead[1] * y[2] - ahead[2] * y[1], ahead[2] * y[0] - ahead[0] * y[2], ahead[0] * y[1] - ahead[1] * y[0]] }
  } else if (spin) {
    const q = toFrame(me.q, at)
    const c = (v: V3): V3 => add(add(mul(q.x, v[0]), q.y, v[1]), q.z, v[2])
    // Round his middle, not round his feet.
    const y = c(base.y)
    f = { o: add(add(at, [0, 1, 0], tall * 0.5), y, -tall * 0.5), x: c(base.x), y, z: c(base.z) }
  }
  // On the alp whoever jumps lies on the way he flies, and is drawn out along it on the way up and on the way down, and round where he sets out, at the top and where he lands: the sleeping dormouse had gone up like a balloon (a stranger, 2027-01-02).
  const leaps = s.map === 'alp' && (me.does === 'hops' || me.does === 'leaves') && !me.climbs ? Math.min(1, t / (me.does === 'hops' ? T.hop : T.leave)) : -1, pulls = leaps < 0 ? 0 : Math.sin(2 * Math.PI * leaps) * (leaps < 0.5 ? 1 : 0.6)
  if (leaps >= 0) {
    const goal = me.does === 'hops' ? add(r.at, [0, 1, 0], 3) : me.lands ?? me.at, way = add(goal, me.from, -1), far = Math.hypot(way[0], way[2]), by = FLIES.leans * pulls * Math.min(1, far)
    // Head first up, feet first down.
    const y = far > 0.05 ? unit([(way[0] / far) * by, 1, (way[2] / far) * by]) : f.y, x = unit(add(f.x, y, -dot(f.x, y)))
    f = { o: add(add(at, [0, 1, 0], tall * 0.5), y, -tall * 0.5), x, y, z: cross(x, y) }
  }
  // How he came down is still in him for a moment: he rolls up out of that and does not jump out of it.
  const rolls = me.does === 'sits' ? 1 - smooth(t / 0.26) : 0
  if (rolls) {
    const q = toFrame(me.q, at), was = (v: V3): V3 => add(add(mul(q.x, v[0]), q.y, v[1]), q.z, v[2]), y = unit(add(mul(f.y, 1 - rolls), was(base.y), rolls + 1e-3)), ahead = add(mul(f.x, 1 - rolls), was(base.x), rolls)
    const x = unit(add(ahead, y, -dot(ahead, y))), z = cross(x, y)
    f = { o: add(add(at, [0, 1, 0], tall * 0.5 * rolls), y, -tall * 0.5 * rolls), x, y, z }
  }
  const stays = !!s.stays && me.does === 'rides', points = !!top && me.wrong < 0.5 && !!me.word && !stays
  // Where it is not straight on he leans over that way, before the crossing and in it.
  // (Who lies round a helmet cannot, without getting up from it.)
  if (points && !(round && l.clings === 1) && f.y[1] > 0.5) {
    const k = (l.behind !== undefined && (s.hats.length || me.nth) ? ON_A_CROWN : LEANS) * clamp(Math.abs(turn(me.yaw - r.yaw)) / 0.9), y = unit(add(f.y, f.x, k)), x = unit(add(f.x, f.y, -k))
    f = { ...f, x, y }
  }
  const asleep = me.does === 'waits' || me.does === 'there' ? sleeps(s, near) : 0
  const refuses = me.does === 'waits' && me.full !== undefined && s.tick - me.full < NO_ROOM
  const pose: LiftPose = {
    // For whom there is no room he shakes his head.
    does: me.does === 'comes' ? 'runs' : refuses ? 'cross' : stays ? 'waits' : me.does, t: refuses ? (s.tick - me.full!) * DT : t, now: s.tick * DT, wave: stays || me.does === 'comes' || (me.does === 'waits' && near < sees(me) && !asleep) ? 1 : 0, asleep,
    point: points ? 0 : null, wrong: me.wrong, danger: r.kind === 'wheel' ? r.danger : 0,
    v: me.does === 'rides' ? r.v : Math.hypot(me.v[0], me.v[2]), lean: top ? Math.asin(Math.max(-1, Math.min(1, -top.y[0] * f.z[0] - top.y[2] * f.z[2]))) : 0,
    high: me.does === 'rides' && r.air > 3 ? Math.min(1, r.air / 16) : 0, squash: me.squash, nth: me.nth, far, falls: me.down, own: me.own, me, feast: feastOf(me, s),
    him: (me.does === 'rides' && !stays) || spin ? null : inFrame(f, add(s.fall?.him.at ?? r.at, [0, 2.6, 0]), size),
    eye: inFrame(f, shot.at, size),
    ...(round && { dome: domeIn(f, round.dome, size) }),
    ...(top && { face: looksTo(f, faces.get(s)?.ahead), left: leftTo(w, l, s) }),
  }
  part.clear()
  l.draw(part, pose)
  if (leaps >= 0) stamp(sink, part, f, [size * (1 - 0.5 * FLIES.long * Math.abs(pulls)), size * (1 + FLIES.long * Math.abs(pulls)), size * (1 - 0.5 * FLIES.long * Math.abs(pulls))])
  else stampIn(sink, part, f, size, asleep ? asleep * (0.12 + 0.12 * Math.sin(s.tick * 0.035 + me.at[0])) : me.squash)
  if ((me.does === 'waits' || me.does === 'there') && !l.awake && !me.dark) {
    const lit = Math.min(1, Math.max(0, ((s.night ?? 0) - 0.5) * 3))
    if (lit) nightLight(sink, s, shot, at, me.yaw, l.tall, lit, asleep, me.nth + at[0])
  }
  const popped = l.want && !stays ? hasTheWord(w, s, shot, l.id) : 0
  if (l.want && popped > 0.02) bubble(sink, top ? besideHim(l, at, shot) : overHim(l, at), shot, refuses ? noRoom : l.want, popped, s.tick * DT, top ? { head: add(at, top.y, l.tall * 0.75) } : { him: add(r.at, [0, 1.8, 0]), least: shot.also && flat(shot.also, at) < 1 ? 3 : undefined })
  const back = pose.back ?? (top && l.back ? backIn(WHERE, l.back) : null)
  return back && domeOut(f, back, size)
}
const WHERE = turned([0, 0, 0], 0)
