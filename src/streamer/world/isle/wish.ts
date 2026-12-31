import { add, Sink, smooth, stamp, sub } from '../../deadwatch/ending/mesh'
import type { Frame, Shot, State, World } from '../types'
import { toEye } from './bubble'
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
 * have on an upright phone. */
const EAR = 0.95, BROAD = 0.44, NEARER = 0.35, EDGE = 10, BUTTONS = 62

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
  const { t } = it, tall = o!.a.lift.tall, px = shot.h / (2 * Math.tan(shot.wide / 2) * foot.far), most = (R.wide / R.large) * shot.w
  const u = smooth((t - GOES) / (THERE - GOES)), much = 1 - smooth((t - LARGE) / SMALLER)
  // It comes by size, and goes on a little past that.
  const pop = t < COMES + POPS ? 1.1 * smooth((t - COMES) / POPS) : 1 + 0.1 * Math.max(0, 1 - (t - COMES - POPS) / 0.1)
  const wide = (R.small + (R.large - R.small) * much) * Math.min(shot.h, most), r = wide * pop * (1 - 0.72 * u)
  const { yaw } = s.ride, right = toEye(seat.o, shot).x, looks = Math.cos(yaw) * right[0] - Math.sin(yaw) * right[2]
  const kept = sides.get(o!.me), side = kept?.since === o!.me.since ? kept.side : sideFor(looks > 0 ? -1 : 1, foot.x, Math.max(EAR, tall * BROAD) * px, R.large * Math.min(shot.h, most), shot)
  sides.set(o!.me, { since: o!.me.since, side })
  // Beside him and whoever sits there, its lower edge where his ears end; and all of it in the picture.
  // Near an edge of it whatever looks at the eye is drawn out, upright more than wide.
  const out = shot.w < shot.h ? 1.4 : 1.16, near = EDGE + (shot.w < shot.h && side > 0 ? BUTTONS : 0), x0 = foot.x + side * (Math.max(EAR, tall * BROAD) * px + wide), x1 = side > 0 ? Math.min(shot.w - near - wide, x0) : Math.max(EDGE + wide, x0), y0 = Math.max(EDGE + wide * out, foot.y - wide)
  // Up first, and then over: so it crosses nobody's face on its way to the tag.
  const to = tag.who === it.id ? tag : { x: x1, y: -2 * wide }, x = x1 + (to.x - x1) * u * u, y = y0 + (to.y - y0) * (1 - (1 - u) * (1 - u))
  const mid = add(seat.o, sub(shot.at, seat.o), NEARER / foot.far), at = toEye(mid, shot), k = (foot.far - NEARER) / foot.far / px
  const p = shot.see(mid)
  if (!p) return
  const g = tipped({ ...at, o: add(add(at.o, at.x, (x - p.x) * k), at.y, (p.y - y) * k) }, side * -0.1), size = r * k
  // Until it sets out its stick is stuck behind his ear, like a pencil.
  if (u < 0.05) stick(sink, g, size, add(add(seat.o, right, side * EAR * 0.55), seat.y, -0.15))
  roundel(sink, g, size)
  stamp(sink, part, { ...g, o: add(g.o, g.z, 0.055 * size) }, [size * 1.2, size * 1.2, size * 0.1])
}
/** The side to which he does not look, unless there is no room for it there. */
function sideFor(side: number, x: number, ear: number, r: number, shot: Shot): number {
  const room = (d: number): number => (d > 0 ? shot.w - x : x) - ear - 2 * r - EDGE - (d > 0 && shot.w < shot.h ? BUTTONS : 0)
  return room(side) >= 0 || room(-side) < room(side) ? side : -side
}
