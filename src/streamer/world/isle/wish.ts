import { add, hex, Sink, smooth, stamp, sub } from '../../deadwatch/ending/mesh'
import type { Shot, State, V3, World } from '../types'
import { disc, toEye } from './bubble'
import type { Lift, LiftMe } from './lift'
import { pileOf } from './pile'

// What a passenger wants, so that nobody can miss it: "one cannot read it, the picture in the bubble is as large as a thumbnail for a second; the cake was delivered because I happened to roll past its table" (a stranger,
// 2026-12-31). When he has got on it is large for a moment, over all of them; then it flies up into the tag, and from there on the tag is that picture. The same thing hangs in the sky over the place (beacons.ts), and
// blinks when it has arrived up there.

/** Seconds: it is there, it sets out, it is in the tag; and for so long the thing in the sky blinks. */
const POPS = 0.16, GOES = 1.15, THERE = 1.55, BLINKS = 0.6
/** Half as high as it is, as a part of the picture's height, and at most of its width; and how near before the eye it hangs, where nothing is before it and nothing drawn out into streaks (draw/rush.ts). */
const LARGE = 1 / 6, WIDE = 0.27, NEAR = 1.5, BUTTONS = 62
const paper = hex(0xfffaf0), line = hex(0x302035)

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
/** `head`: over whoever sits highest. */
export function wishLarge(sink: Sink, w: World, s: State, shot: Shot, head: V3): void {
  // A film has its own words.
  if (shot.talk !== undefined) return
  const it = wishing(w, s), o = it && pileOf(w, s).find(({ a }) => a.id === it.id), want = o?.a.lift.want, p = shot.see(head)
  if (!it || !want || !p || it.t < 0 || it.t >= THERE) return
  let part = made.get(want)
  if (!part) {
    made.set(want, (part = new Sink()))
    want(part)
  }
  const { t } = it, all = shot.h / (2 * Math.tan(shot.wide / 2)), px = all / NEAR, R = Math.min(LARGE * shot.h, WIDE * shot.w)
  const u = smooth((t - GOES) / (THERE - GOES)), to = tag.who === it.id ? tag : { x: p.x, y: p.y }
  const pop = t < POPS ? 1.12 * smooth(t / POPS) : 1 + 0.12 * Math.max(0, 1 - (t - POPS) / 0.14), r = R * pop * (1 - 0.86 * u)
  // All of it is in the picture, and none of it before his face; upright what is near the upper edge is drawn out.
  // Nor does it lie on the buttons, which stand at the right edge.
  const from = { x: Math.max(R + 8, Math.min(shot.w - R - (shot.w < shot.h ? BUTTONS : 8), p.x)), y: Math.max(R * (shot.w < shot.h ? 1.4 : 1.12) + 8, p.y - R * 1.44) }, x = from.x + (to.x - from.x) * u, y = from.y + (to.y - from.y) * u - Math.sin(u * Math.PI) * R * 0.25
  const mid = add(shot.at, sub(head, shot.at), NEAR / p.far), f = toEye(mid, shot), at = add(add(f.o, f.x, (x - p.x) / px), f.y, (p.y - y) / px), k = r / px
  const g = { ...f, o: at }
  disc(sink, g, k, line, -0.03 * k, 40)
  disc(sink, g, k * 0.93, paper, 0, 40)
  // Down to whoever thinks it, as long as it is over him.
  if (u < 0.05) for (const [far, size] of [[1.12, 0.13], [1.3, 0.075]] as const) {
    const dot = { ...f, o: add(at, f.y, -far * k) }
    disc(sink, dot, size * k * 1.25, line, -0.03 * k, 14)
    disc(sink, dot, size * k, paper, 0, 14)
  }
  stamp(sink, part, { ...f, o: add(at, f.z, 0.1 * k) }, [k * 1.14, k * 1.14, k * 0.1])
}
