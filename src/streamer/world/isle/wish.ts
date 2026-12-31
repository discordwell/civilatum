import { add, cross, Sink, smooth, stamp, sub, unit } from '../../deadwatch/ending/mesh'
import type { Frame, Shot, State, World } from '../types'
import type { Lift, LiftMe } from './lift'
import { roundel, stick, tipped } from './paper'
import { pileOf } from './pile'

// What a passenger wants, so that nobody can miss it: "one cannot read it, the picture in the bubble is as large as a thumbnail for a second; the cake was delivered because I happened to roll past its table" (a stranger,
// 2026-12-31). When he has got on he holds up a piece of paper with it: a third of a second large, then as small as it may be to be read. Then it flies up into the tag, and from there on the tag is that picture. The same thing
// hangs in the sky over the place (beacons.ts), and blinks when it has arrived up there.
// It stands beside whoever wants it, on the side to which the mouse does not look, with its lower edge where the ears end: over the two of them it had hidden his face for a whole second of the two in which somebody gets
// on (an art director, 2026-12-31).

/** Seconds after he has landed up there: it comes, it is large until, it sets out, it is in the tag; and for so long the thing in the sky blinks. */
const COMES = 0.5, POPS = 0.12, LARGE = COMES + 0.33, SMALLER = 0.14, GOES = COMES + 1.2, THERE = GOES + 0.38, BLINKS = 0.6
/** Half as wide as it is, as a part of the picture's height, and at most of its width: large, and then. */
const R = { large: 0.125, small: 0.07, wide: 0.17 }
/** Metres beside the middle of him that belong to his ear, and to whoever sits up there for each metre of his height; so much nearer to the eye than he it is held; pixels from the edge of the picture, and those the buttons
 * have on an upright phone; so many metres over the crown of whoever carries him its lower edge is; pixels of half of it that it has at
 * least. */
const EAR = 0.95, BROAD = 0.44, NEARER = 0.35, OVER = 0.22, LEAST = 22, EDGE = 10, BUTTONS = 62

/** Seconds since he has got on, the first time, and less than nothing while he is still in the air; null: that is over, or he is not the first of his kind who asks for it. */
function since(me: LiftMe, s: State): number | null {
  const t = (s.tick - me.since) / 60
  if (me.does === 'hops' && !me.falls.length && me.rode === me.since) return -1
  return me.does === 'rides' && !me.falls.length && me.rode !== undefined && me.since - me.rode < 60 && t < THERE + BLINKS ? t : null
}
/** Whose it is now, and since when. */
export function wishing(w: World, s: State): { id: string; t: number } | null {
  const all = pileOf(w, s)
  for (const { a, me } of [...all].reverse()) {
    const t = a.lift.want ? since(me, s) : null
    // Of five ducklings only the first one says where to.
    if (t !== null && !all.some((o) => o.me !== me && o.me.does === 'rides' && o.a.lift.want === a.lift.want)) return { id: a.id, t }
  }
  return null
}
/** The tag has it now, and is there from here on. */
export const arrived = (w: World, s: State, id: string): boolean => { const it = wishing(w, s); return !it || it.id !== id || it.t > THERE - 0.06 }
/** How much larger the thing in the sky is just now; 0: not to be seen, for a moment. */
export function blinks(w: World, s: State, of: string): number {
  const it = wishing(w, s), t = it?.id.startsWith(of) ? it.t - THERE : -1
  return t < 0 ? 1 : t < 0.1 ? 0 : 1 + 0.5 * (1 - smooth((t - 0.1) / (BLINKS - 0.1)))
}

/** Where the tag is in the picture, in CSS pixels: games/bigCheese/Goal.tsx says it in every picture. Beside the state, as an eye is. */
export const tag = { x: 0, y: 0, who: '' }

const made = new Map<Lift['want'], Sink>()
/** On which side of him it is: it stays there, wherever he looks meanwhile. */
const sides = new WeakMap<LiftMe, { since: number; side: number }>()
/** `seats`: where whoever sits up there has his feet, in this picture. */
export function wishLarge(sink: Sink, w: World, s: State, shot: Shot, seats: ReadonlyMap<string, Frame>): void {
  // A film has its own words.
  if (shot.talk !== undefined) return
  const it = wishing(w, s), o = it && pileOf(w, s).find(({ a }) => a.id === it.id), want = o?.a.lift.want, seat = it && seats.get(it.id), foot = seat && shot.see(seat.o)
  if (!it || !want || !seat || !foot || it.t < COMES || it.t >= THERE) return
  let part = made.get(want)
  if (!part) {
    made.set(want, (part = new Sink()))
    want(part)
  }
  // It lies level in the picture, as a caption does: so it is round and as large as it should be wherever it stands there, and all of it can be kept inside.
  const z = unit(sub(shot.at, shot.aim)), right = unit(cross(shot.up, z)), up = cross(z, right), { t } = it, tall = o!.a.lift.tall, all = shot.h / (2 * Math.tan(shot.wide / 2)), px = all / foot.far, most = (R.wide / R.large) * shot.w
  const u = smooth((t - GOES) / (THERE - GOES)), much = 1 - smooth((t - LARGE) / SMALLER), flies = tag.who === it.id
  // It comes by size, and goes on a little past that; and where there is no tag it goes by size as well.
  const pop = t < COMES + POPS ? 1.1 * smooth((t - COMES) / POPS) : 1 + 0.1 * Math.max(0, 1 - (t - COMES - POPS) / 0.1)
  const { yaw } = s.ride, looks = Math.cos(yaw) * right[0] - Math.sin(yaw) * right[2], ear = Math.max(EAR, tall * BROAD) * px
  const kept = sides.get(o!.me), side = kept?.since === o!.me.since ? kept.side : sideFor(looks > 0 ? -1 : 1, foot.x, ear, R.large * Math.min(shot.h, most), shot)
  sides.set(o!.me, { since: o!.me.since, side })
  // Beside him and whoever sits there, its lower edge a hand over where his ears end; and smaller where there is less room than that.
  const near = EDGE + (shot.w < shot.h && side > 0 ? BUTTONS : 0), room = (side > 0 ? shot.w - near - foot.x : foot.x - EDGE) - ear
  const wide = Math.min((R.small + (R.large - R.small) * much) * Math.min(shot.h, most), Math.max(LEAST, room / 2.1)), size = wide * pop * (1 - (flies ? 0.72 : 1) * u), x0 = foot.x + side * (ear + wide), x1 = side > 0 ? Math.min(shot.w - near - wide * 1.1, x0) : Math.max(EDGE + wide * 1.1, x0), y0 = Math.max(EDGE + wide * 1.1, foot.y - wide - OVER * px)
  // He raises it from his side, and without a tag takes it down again. To the tag it goes up first, and then over: so it crosses nobody's face on its way there.
  const hand = add(add(seat.o, right, side * Math.min(0.4, tall * 0.34)), seat.y, tall * 0.24), from = shot.see(hand) ?? foot, held = Math.min(1, pop) * (flies ? 1 : 1 - u)
  const x = flies && u > 0 ? x1 + (tag.x - x1) * u * u : from.x + (x1 - from.x) * held, y = flies && u > 0 ? y0 + (tag.y - y0) * (1 - (1 - u) * (1 - u)) : from.y + (y0 - from.y) * held
  const deep = Math.max(0.5, foot.far - NEARER), k = deep / all
  const g = tipped({ o: add(add(add(shot.at, z, -deep), right, (x - shot.w / 2) * k), up, (shot.h / 2 - y) * k), x: right, y: up, z }, side * -0.1)
  // Until it sets out whoever wants it holds it up by its stick: at the ear of the mouse alone it had been taken for a wish of his (a stranger, 2026-12-31).
  if (u < 0.05 || !flies) stick(sink, g, size * k, hand, true)
  roundel(sink, g, size * k)
  stamp(sink, part, { ...g, o: add(g.o, g.z, 0.055 * size * k) }, [size * k * 1.2, size * k * 1.2, size * k * 0.1])
}
/** The side to which he does not look, unless there is no room for it there. */
function sideFor(side: number, x: number, ear: number, r: number, shot: Shot): number {
  const room = (d: number): number => (d > 0 ? shot.w - x : x) - ear - 2 * r - EDGE - (d > 0 && shot.w < shot.h ? BUTTONS : 0)
  return room(side) >= 0 || room(-side) < room(side) ? side : -side
}
