import { add, clamp, mul, smooth, sub, type V3 } from '../../deadwatch/ending/mesh'
import { heightAt } from '../solid'
import type { Eye, State, Wheel, World } from '../types'
import { asAlways, keepsAll, spanOf } from './compose'
import { topOfAll } from './frame'
import { saw } from './level'
import { filled, leaves, sightOf, type Sight } from './sight'

// On the alp nothing goes out of his way: no post melts, no bell, no leaf (two art directors, 2027-01-02: "nothing is ever half there"). What stands there stands there, whole and sharp, and it is the lens that goes round it (level.ts), long before it is between the two. Something thin may
// cross him for two or three tenths of a second. This is what happens when all of that did not do, and somebody still is, or comes, between him and whoever looks: one cut, along the very line on which one saw him, to this side of what hides him. He is as large as before and at the same place in the
// picture, and rolls the same way; and when one sees him again from back there the lens goes back along that line, softly. Only where there is no room on that line either it is another place round him, the nearest from which one sees him, and rather on the same side of his way.

// And it is the one place that knows of all cuts, whoever makes them: two of them, one right after the other, are one; and nobody cuts while he is in the air. Until it may the picture of before goes on with him, as it was ("two cuts in two tenths, one single picture between them": the ox, 2027-01-02).

/** So much of him is hidden: then he counts as hidden; and with so little he is seen. */
const HID = 0.34, SEEN = 0.12, /** And with so much of him hidden it waits for nothing. */ MUCH = 0.6
/** For so many ticks something may cross him, if it is gone again by then; and so many seconds ahead one asks that. */
const CROSSES = 13, SOON = 0.22, COMES = [0.2, 0.45, 0.75] as const
/** And for so many a part of his face may be behind something. */
const BRUSHES = 54
/** From one cut to the next, and after one that anybody else has made, so many ticks at least (a second and a half); and only when he has been hidden for that long, sooner. */
const APART = 90, LONG = 40
/** Ticks from one search to the next. */
const AGAIN = 9
/** Metres from him: no nearer than that, and so much room before what hides him. */
const NEAREST = 3.1, ROOM = 0.7
/** Back there one sees him for so many ticks; then it goes back in so many. */
const FREE = 18, BACK = 54, /** From farther off than that, in metres, it does not go back but cuts. */ FARTHEST = 8
/** Another place round him: so far round, in radians, and so far off. */
const TURNS = [0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8] as const, FAR = [7, 5.4, 4.2, 3.3] as const
/** What it costs, as so much of him hidden: for each radian round him, for each metre nearer than that, and on the other side of his way. */
const DEAR = { turn: 0.14, near: 0.09, side: 0.5 } as const, CLOSE = 6.4

/** In the air nobody cuts, nor so many ticks after he has come down: one sees the cheese hit the ground. But he may hop along over stones: it waits no longer than that. And so soon the lens goes up and down with him. */
const LANDS = { air: 14, after: 39, most: 110, /** Sooner where it looks down at him so steeply, in radians, or he has come so near to it, in metres. */ soon: 30, steep: 0.55, near: 4.6 } as const, DROPS = 10

/** A picture as it stands to him. */
interface Held { at: V3; aim: V3; eye: Eye; /** It stood still while he went, as on a stand: there it stays, and looks after him. */ stands?: V3 }
interface Glide {
  tick: number
  /** What was asked for last, and where he was then: how fast the two go; and what was shown. */
  at: V3
  him: V3
  shown: Eye
  /** Metres that went on from one look to the next, for each that he did. */
  flies: number
  hid: number
  /** The last cut, the last tick of a jump, and since when one has been kept waiting. */
  cut: number
  air: number
  waits: number
  /** What is shown instead of what was asked for: it has cut in (`in`), or the picture of before goes on. Since when; for how many ticks one has seen him from back there; and the tick at which it began to go back. */
  held: (Held & { in: boolean }) | null
  since: number
  clear: number
  back: number
  /** So much higher it stands than where it was, in metres, for something low is before his wheel. */
  lift: number
  /** His height, a little behind him; and the tick from which on it may look for another place again. */
  y: number
  next: number
  /** For so many ticks something has lain over a part of his face. */
  brush: number
}
const all = new WeakMap<State, Glide>()
/** What it is at: for whoever measures it. */
export const glideOf = (s: State): Glide | undefined => all.get(s)

/** Of him, from the middle of his cheese to his helmet, and across: what has to be seen, and how much each counts. */
const FACE = 2.85, PARTS = [[0.5, 0.5, 0.7], [1.3, 0.6, 1], [2.1, 0.4, 1], [FACE, 0.5, 2], [3.3, 0.35, 1.2]] as const, SIDES = [0, 1, -1] as const, THICK = 1, /** He is so thick; but what he has before his very nose covers it. */ NOSE = 0.55
/** How much of him is behind something, seen from there, 0 to 1. `by`: so far on he will be. */
export const hiddenFrom = (s: State, see: Sight, eye: V3, by?: V3): number => before(s, see, eye, by).hid
/** The same, and whether any of it lies over his face. */
function before(s: State, see: Sight, eye: V3, by: V3 = [0, 0, 0]): { hid: number; face: boolean } {
  const r = s.ride as Wheel, at = add(r.at, by), [ux, uy, uz] = r.up, far = Math.hypot(eye[0] - at[0], eye[2] - at[2]) || 1, sx = (eye[2] - at[2]) / far, sz = -(eye[0] - at[0]) / far, more = 2 * (r.radius - 1)
  let [hid, sum, face] = [0, 0, 0]
  for (const [up, wide, much] of PARTS) for (const side of SIDES) {
    const h = up > 1.5 ? up + more : up * r.radius, p: V3 = [at[0] + ux * h + sx * side * wide, at[1] + uy * h, at[2] + uz * h + sz * side * wide], l = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])
    sum += much
    if (see(eye, p) * l < l - (up === FACE ? NOSE : THICK)) (hid += much), up === FACE && face++
  }
  // With a post before his nose one does not see him, however much there is of him beside it.
  return { hid: face > 1 ? Math.max(hid / sum, 0.25 * face) : hid / sum, face: face > 0 }
}
/** How much of his cheese is behind something, 0 to 1. */
export function wheelHid(s: State, see: Sight, eye: V3): number {
  const { at, radius } = s.ride as Wheel, far = Math.hypot(eye[0] - at[0], eye[2] - at[2]) || 1, sx = (eye[2] - at[2]) / far, sz = -(eye[0] - at[0]) / far
  let n = 0
  for (const [side, up] of [[0, 0.4], [0.7, 0.9], [-0.7, 0.9], [0, 1.6]] as const) { const p: V3 = [at[0] + sx * side, at[1] + up * radius, at[2] + sz * side], l = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]); if (see(eye, p) * l < l - 0.6) n++ }
  return n / 4
}
/** So much higher it goes for that, 0.9 of his wheel, and how soon. */
const LIFT = 1.8, LIFTS = 4
/** In a wall or right at it, or in the middle of something closed, a chimney, where nothing touches it. */
const inStone = (w: World, s: State, p: V3, by: number): boolean => w.solid.touch(p, by).length > 0 || !!leaves(w, s, p)
/** Whether a lens may stand there: in nothing, over the ground and the grass, and not right before something. */
function room(w: World, s: State, p: V3, over: boolean): boolean {
  const land = heightAt(w.land, p[0], p[2])
  return !inStone(w, s, p, 0.5) && !(over && p[1] < land + 0.5 + w.map.level!.grass(w, p[0], p[2]) * 0.6)
}

const bad = (p: V3, him: V3): boolean => { const d = sub(p, him), flat = Math.hypot(d[0], d[2]); return Math.atan2(d[1] - 2, flat) > LANDS.steep || flat < LANDS.near }
/** So much less it goes than he does, and it stands. */
const STANDS = 0.25
/** Nearer to his middle than that, in metres and across, nobody looks at him. */
const THROUGH = 2.2
/** Farther than that in one look, beside how far he has gone himself, and it is a cut. */
const JUMPS = 1.6
export function glides(w: World, s: State, e: Eye, shape: number): Eye {
  const was = all.get(s), gone = was ? s.tick - was.tick : 0, r = s.ride, his = !s.fall && !s.hang && !s.rail && r.kind === 'wheel' && !e.still
  const g: Glide = was && gone >= 0 && gone < 30 ? was : { tick: s.tick, at: e.at, him: r.at, shown: e, flies: 1, hid: 0, cut: -1e6, air: -1e6, waits: 0, held: null, since: 0, clear: 0, back: -1, y: r.at[1], next: 0, lift: 0, brush: 0 }
  if (g !== was) all.set(s, g)
  const last = { at: g.shown.at, him: g.him }
  /** Another place, if there is one; asked no oftener than that. */
  const seeks = (see: Sight, at: V3, by: V3, now: number): V3 | null => { if (s.tick < g.next) return null; g.next = s.tick + AGAIN; return finds(w, s, see, at, by, now) }
  const lets = (): void => void Object.assign(g, { held: null, lift: 0, hid: 0, clear: 0, back: -1, waits: 0 }), show = (shown: Eye): Eye => { const l = Math.hypot(...sub(r.at, last.him)); if (gone > 0 && l > 0.01) g.flies += (Math.min(2, Math.hypot(...sub(shown.at, last.at)) / l) - g.flies) * 0.4; return saw(s, (g.shown = shown)) }
  if (!his) { lets(); Object.assign(g, { tick: s.tick, at: e.at, him: r.at, y: r.at[1] }); return show(e) }
  if (gone > 0) {
    const went = sub(r.at, g.him), flew = sub(sub(e.at, g.at), went), jumps = Math.hypot(...flew) > JUMPS
    if ((r as Wheel).air > LANDS.air) g.air = s.tick
    g.y += (r.at[1] - g.y) * (1 - Math.exp((-DROPS * gone) / 60))
    const see = sightOf(w, s), full = filled(w, s), k = (SOON * 60) / gone, by = mul(went, k), /** On its way back from somewhere it would go through him. */ through = Math.hypot(e.at[0] - r.at[0], e.at[2] - r.at[2]) < THROUGH && Math.abs(e.at[1] - r.at[1] - 2) < 3.5, asked = through || full(e.at, 0.2) ? { hid: 1, face: true } : before(s, see, e.at), here = g.held && g.back < 0 ? before(s, see, g.held.stands ?? add(g.shown.at, went)) : asked, since = s.tick - g.cut, may = since >= APART && s.tick - g.air > LANDS.after
    // A pole over half of his nose for as long as he stands there is as bad as one over all of him.
    g.brush = here.face ? g.brush + gone : 0
    const now = !g.held && g.brush > BRUSHES ? Math.max(asked.hid, HID + 0.1) : asked.hid
    const hold = (held: Held & { in: boolean }, cuts = held.in): void => void Object.assign(g, { held, since: s.tick, hid: 0, brush: 0, clear: 0, back: -1, waits: 0, y: r.at[1], ...(cuts && { cut: s.tick }) })
    if (!g.held) {
      // (Nor to where one does not see him.)
      const then = jumps && may ? 0.9 * hiddenFrom(s, see, add(e.at, mul(went, 24 / gone)), mul(went, 24 / gone)) : 0
      if (((jumps && (!may || Math.max(now, then) > HID)) || (through && !inStone(w, s, g.shown.at, 0.2))) && g.shown !== e && hiddenFrom(s, see, add(g.shown.at, went)) < HID) hold({ at: sub(g.shown.at, g.him), aim: sub(g.shown.aim, g.him), eye: g.shown, in: false, ...(g.flies < STANDS && { stands: g.shown.at }) })
      else if (jumps) Object.assign(g, { cut: s.tick, hid: 0 })
      else {
        g.hid = now > HID ? g.hid + gone : 0
        // He is about to roll behind something, and for longer than that: then it does not wait until he is there.
        const goes = may && s.tick % 6 < gone && COMES.every((t) => { const on = mul(went, (t * 60) / gone); return hiddenFrom(s, see, add(add(e.at, on), mul(flew, Math.min((t * 60) / gone, 8))), on) > HID })
        if (goes) { const to = seeks(see, e.at, by, 1); if (to) hold({ at: sub(to, r.at), aim: [0, 0, 0], eye: e, in: true }) }
        // What only crosses him is gone in a moment.
        if (!g.held && g.hid && (g.hid > CROSSES || hiddenFrom(s, see, add(add(e.at, by), mul(flew, Math.min(k, 8))), by) > HID) && (may || (g.hid > LONG && now > MUCH && since > APART / 2))) { const to = seeks(see, e.at, by, now); if (to) hold({ at: sub(to, r.at), aim: [0, 0, 0], eye: e, in: true }) }
      }
    } else if (g.back < 0) {
      // Along with him it would go into a wall: there it stops, and looks after him.
      if (!g.held.stands && inStone(w, s, add(g.shown.at, went), 0.3)) g.held = { ...g.held, stands: sub(g.shown.at, [0, g.lift, 0]) }
      const own = g.shown.at, to = g.held.stands ? own : add(own, went), hid = full(to, 0.1) ? 1 : Math.max(here.hid, g.brush > BRUSHES ? HID + 0.1 : 0)
      g.waits += gone
      g.clear = now < SEEN ? g.clear + gone : 0
      g.hid = hid > HID ? g.hid + gone : 0
      // Over the leg of an ox, over a stone: one sees the cheese come down behind it.
      const low = wheelHid(s, see, [to[0], to[1] - g.lift, to[2]]), rises = low > 0.4 && wheelHid(s, see, [to[0], to[1] - g.lift + LIFT, to[2]]) < low - 0.3
      g.lift += ((rises ? LIFT : 0) - g.lift) * (1 - Math.exp((-LIFTS * gone) / 60))
      const ready = g.held.in ? g.clear >= FREE && since > APART : g.clear >= FREE / 2 && (may || (!(r as Wheel).air && g.waits > (bad(own, r.at) ? LANDS.soon : LANDS.most)))
      if (ready && Math.hypot(...sub(own, e.at)) < FARTHEST && along(w, s, see, own, e.at)) g.back = s.tick
      // No way back but a cut: when he has been seen from there for long enough, or is not seen from here.
      else if ((ready && !g.held.in) || (g.hid > CROSSES && since > (g.hid > LONG && hid > MUCH ? APART / 2 : APART))) {
        if (now < SEEN) lets(), (g.cut = s.tick)
        else if (g.hid > CROSSES) { const to = seeks(see, own, by, hid); if (to) hold({ at: sub(to, r.at), aim: [0, 0, 0], eye: e, in: true }) }
      }
    // Somebody cuts while it is on its way back: what one sees now goes on.
    } else if (jumps) hold({ at: sub(g.shown.at, g.him), aim: sub(g.shown.aim, g.him), eye: g.shown, in: false })
    else if (s.tick - g.back >= BACK) lets()
    Object.assign(g, { tick: s.tick, at: e.at, him: r.at })
  }
  if (!g.held) return show(e)
  const { held } = g, k = g.back < 0 ? 0 : smooth(clamp((s.tick - g.back) / BACK)), him: V3 = [r.at[0], g.y, r.at[2]], from = add(held.stands ?? lifted(w, add(him, held.at)), [0, g.lift, 0])
  // Cut in he is as large as always and where he always is; a picture that goes on is the one it was, and all of him is in it.
  const own = held.in ? asAlways(e, s, from, shape) : ((to: Eye) => (to.part ? to : keepsAll(to, spanOf(s))))({ ...held.eye, at: from, aim: add(him, held.aim) })
  if (!k) return show(own)
  const at = lifted(w, add(r.at, round(sub(own.at, r.at), sub(e.at, r.at), k)))
  // Something has come between the two places meanwhile.
  if (inStone(w, s, at, 0.2)) { lets(); g.cut = s.tick; return show(e) }
  const way = (q: Eye): V3 => { const d = sub(q.aim, q.at); return mul(d, 10 / (Math.hypot(...d) || 1)) }
  return show({ ...e, at, aim: add(at, add(mul(way(own), 1 - k), mul(way(e), k))), up: add(mul(own.up, 1 - k), mul(e.up, k)), wide: own.wide + (e.wide - own.wide) * k })
}
/** From one place round him to the other: round him, and not through him. */
function round(a: V3, b: V3, k: number): V3 {
  if (!k) return a
  const [m, n] = [Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2])], from = Math.atan2(a[2], a[0]), d = Math.atan2(b[2], b[0]) - from, by = Math.atan2(Math.sin(d), Math.cos(d)), far = m + (n - m) * k, turn = from + by * k
  return [Math.cos(turn) * far, a[1] + (b[1] - a[1]) * k, Math.sin(turn) * far]
}
/** He rolls on and the ground comes up. */
function lifted(w: World, p: V3): V3 {
  const land = heightAt(w.land, p[0], p[2]), floor = Math.max(w.solid.under(p[0], p[1] + 0.8, p[2])?.y ?? -Infinity, land === land && p[1] > land - 1.5 ? land : -Infinity)
  return p[1] < floor + 0.8 ? [p[0], floor + 0.8, p[2]] : p
}
/** The way round him from the one to the other is open, and one sees him from all of it. */
export function along(w: World, s: State, see: Sight, a: V3, b: V3): boolean {
  const at = s.ride.at, [p, q] = [sub(a, at), sub(b, at)], all = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => add(at, round(p, q, u)))
  return all.every((p, i) => !i || see(all[i - 1]!, p) === 1) && all.slice(1, -1).every((p) => hiddenFrom(s, see, p) < 2 * SEEN && !inStone(w, s, p, 0.5))
}

/** One has to see him from there for a while: at so many seconds from now, and how much each counts, for who knows where he will be. */
const WHEN = [[0, 1], [0.22, 1], [0.5, 0.9], [0.9, 0.7], [1.3, 0.5]] as const
function finds(w: World, s: State, see: Sight, from: V3, by: V3, now: number): V3 | null {
  const r = s.ride as Wheel, head = Math.min(2.6, topOfAll(s)[1] - r.at[1]), him: V3 = [r.at[0], r.at[1] + head, r.at[2]], way = sub(from, him), l = Math.hypot(...way) || 1, over = r.at[1] > heightAt(w.land, r.at[0], r.at[2]) - 1, full = filled(w, s), good = (p: V3): number => (!room(w, s, p, over) || full(p, 0.4) ? 1 : WHEN.reduce((n, [t, much]) => { if (n > 0.9) return n; const on = mul(by, t / SOON), q = add(p, on); return Math.max(n, much * (t && (full(q, 0) || inStone(w, s, q, 0.3)) ? 1 : hiddenFrom(s, see, q, on))) }, 0))
  const a = Math.atan2(way[2], way[0]), high = clamp(way[1], 0.3, 2.2), side = (t: number): number => Math.sign(-Math.cos(t) * Math.sin(r.yaw) - Math.sin(t) * Math.cos(r.yaw)), own = side(a), free = Math.min(l, see(him, from) * l - ROOM), /** To his other side left is right: whoever steers would have to think about that. */ steers = Math.abs(s.input.lean) > 0.1 ? 3 : 1
  let best: { p: V3; bad: number } | null = null
  const tries = (p: V3, cost: number): void => { if (best && cost >= best.bad) return; const bad = good(p) + cost; if (!best || bad < best.bad) best = { p, bad } }
  // Along the line, from as far off as one sees him; too near it is no better than from elsewhere.
  for (let d = free; d >= NEAREST; d -= 0.5) tries(add(him, mul(way, d / l)), Math.max(0, CLOSE - d) * DEAR.near)
  for (const turn of TURNS) for (const far of FAR) { const t = a + turn; tries(lifted(w, [him[0] + Math.cos(t) * far, him[1] - 0.4 + high * (far / 7), him[2] + Math.sin(t) * far]), Math.abs(turn) * DEAR.turn + Math.max(0, CLOSE - far) * DEAR.near + (side(t) === own ? 0 : DEAR.side * steers)) }
  return best && (best as { bad: number }).bad < now - 0.1 ? (best as { p: V3 }).p : null
}
