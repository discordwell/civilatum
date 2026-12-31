import { clamp, lerp, mix3, smooth } from '../../../deadwatch/ending/mesh'
import { LATER } from '../../ride/fall'
import { say } from '../../ride/moments'
import { newWheel } from '../../ride/state'
import { wrap } from '../../ride/tuning'
import { leaning, toQuat } from '../../ride/turns'
import type { State, V3, Wheel, World } from '../../types'
import { boxOf, cutOf, drop, erase, mark, putBack } from '../cursor/boxes'
import { DECK, type Deck } from '../cursor/deck'
import { go, press } from '../cursor/hand'
import { heaves } from '../cursor/rings'
import { DOWN, secs, type Cursor } from '../cursor/state'
import { at, BUTTONS, HOME, KNOBS, LEDGE, LEFT, LIFT, LOOK, RIGHT, SILL, uvw } from './plan'
import { FINALE, to, type Finale, type Swat } from './state'

// Up the last window: along its sill, up with the handle of its scroll bar, and back along its top. He rides it himself; only the handle has him in its hand, and the glass, when
// he has come off the top: he goes down it, and is back at the scroll bar in a moment.

/** As large as it is here: to a button of this window as an arrow is to a button on a desk. */
export const SIZE = 2.4
/** Seconds after he is out: the arrow is there, it clicks, and the window grows until it stands; it takes hold of a corner, and sets it straight; it goes to the button that says Empty. As large as a
 * church it takes its time, and one sees it beside him: in a third of a second it had been half a button before the lens (2026-12-31). */
export const OPENS = { comes: 0.35, clicks: 0.85, stands: 2.1, corner: 2.35, takes: 2.7, straight: 3.4, looks: 3.65, empty: 4.4 } as const
/** So crooked it hangs at first, in radians. */
const CROOKED = 0.03
export const crooked = (me: Finale, s: State): number => CROOKED * (1 - smooth((secs(s, me.open) - OPENS.takes - 0.1) / (OPENS.straight - OPENS.takes - 0.1)))
export const isOpen = (me: Finale, s: State): boolean => me.open > 0 && secs(s, me.open) >= OPENS.clicks
/** Its sill is where he stands, and he can go. */
export const stands = (me: Finale, s: State): boolean => me.open > 0 && secs(s, me.open) >= OPENS.stands - 0.1

const EMPTY: V3 = at(BUTTONS.Empty.u + 6, BUTTONS.Empty.v + 5, 7), CORNER: readonly [number, number] = [-LOOK.wide / 2 + 3, LOOK.high / 2 - 3]

/** What it does as it opens the window, by the clock. */
function opening(me: Finale, c: Cursor, s: State): void {
  const tick = s.tick - me.open, cue = (sec: number): boolean => tick === Math.round(sec * 60), t = tick / 60
  if (cue(OPENS.comes)) {
    c.at = at(70, 90, 60)
    go(c, s, at(-4, 12, 6), 0, 0.42)
  }
  if (cue(OPENS.clicks)) {
    press(c, s)
    say(s, 'lastWindow', 4, at(0, 0, 0), 1)
  }
  // He looks up at it, until he goes.
  if (cue(OPENS.clicks + 0.25) && !s.act) s.act = { kind: 'lookUp', tick: s.tick }
  if (s.act?.kind === 'lookUp' && (s.input.drive || s.input.lean || s.fall || t > OPENS.empty + 1.5)) s.act = null
  if (cue(OPENS.corner)) go(c, s, at(...CORNER, 4), 0, 0.3)
  if (cue(OPENS.takes)) press(c, s, true)
  if (t > OPENS.takes && t < OPENS.straight) {
    const a = crooked(me, s)
    c.at = at(CORNER[0] - CORNER[1] * a, CORNER[1] + CORNER[0] * a, 4)
    if (tick % 24 === 0) say(s, 'slips', 1, c.at, 0.7)
  }
  if (cue(OPENS.straight)) {
    c.holds = false
    say(s, 'tonk', 3, c.at, 1)
  }
  if (cue(OPENS.looks)) go(c, s, at(-34, 10, 16), 0, 0.4)
  if (cue(OPENS.empty)) go(c, s, EMPTY, 0, 0.9)
  // It takes its time: down, nearly, and up again.
  if (t > OPENS.empty + 1.2 && !me.swats && !me.swat && !c.move) {
    const k = ((t - OPENS.empty - 1.2) % 2.6) / 2.6
    c.at = add3(EMPTY, [0, -1.6 * Math.sin(Math.min(1, k * 2) * Math.PI), 0])
  }
}
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

// ---- what it does to him

/** From the sign to the blow, in seconds; how fast a wave runs along the frame, and how far; how long a piece is missing, and half of how long that is. */
export const RING = { notice: 1.35, fast: 13, far: 62 }, BOX = { draws: 0.4, marked: 0.75, notice: 1.5, gone: 2.8, half: 3 }, END = { waits: 0.55, comes: 0.24 }
const CUT = 'finale'
/** On the sill it only shows what it can do. On the top it does one thing after the other as he comes along, each so far before him; whoever has come down the glass is spared some of it. */
const PLAN: readonly { kind: Swat['kind']; at: number; ahead: number; top: boolean; most: number }[] = [
  { kind: 'ring', at: HOME + 5, ahead: 17, top: false, most: 0 },
  { kind: 'ring', at: 44, ahead: 22, top: true, most: 2 },
  { kind: 'box', at: 22, ahead: 22, top: true, most: 0 },
  { kind: 'ring', at: -6, ahead: 22, top: true, most: 1 },
  { kind: 'end', at: -24, ahead: 0, top: true, most: 1e9 },
]
const LAST = PLAN.length - 1
/** Where the arrow is when it has run into the end of the frame: its tip is 3.5 m deep in it. */
const STUCK_AT: V3 = at(-LOOK.wide / 2 + 3.5 - DECK.tip * SIZE, LEDGE.v, LEDGE.w)
export const inEnd = (me: Finale, s: State): Deck => {
  const t = me.stuck ? secs(s, me.stuck) : 0, wag = me.stuck ? Math.exp(-t * 3.4) * Math.sin(t * 40) * 0.07 : 0
  // Every now and then it pulls, and does not get out.
  const k = t % 1.7 - 1.1, pulls = me.stuck && t > 1 && k > 0 ? Math.sin(k * 60) * Math.sin((k / 0.6) * Math.PI) : 0
  return { at: add3(STUCK_AT, [pulls * 0.12, 0, 0]), yaw: RIGHT, pitch: wag + pulls * 0.012, roll: wag * 0.6 + pulls * 0.02, size: SIZE, press: 0 }
}

function swats(me: Finale, c: Cursor, s: State, w: World): void {
  const [u, v] = me.near, top = v > 0
  if (!me.swat) {
    if (s.fall || !me.ups && top) return
    // Whatever he has rolled past does not come any more.
    while (me.swats < LAST && (PLAN[me.swats]!.most < me.slid || (top && !PLAN[me.swats]!.top) || (top && PLAN[me.swats]!.kind !== 'end' && u < PLAN[me.swats]!.at - 12))) me.swats++
    const p = PLAN[me.swats]
    if (!p || p.top !== top || (top ? u > p.at : u < p.at)) return
    me.swat = { kind: p.kind, u: top ? u - p.ahead : u + p.ahead, tick: s.tick + 1 }
    me.swats++
    return
  }
  const { kind, u: x, tick } = me.swat, n = s.tick - tick, cue = (sec: number): boolean => n === Math.round(sec * 60), t = n / 60
  const base = top ? LEDGE.v : SILL.v, mid = top ? LEDGE.w : SILL.mid
  if (kind === 'ring') {
    if (cue(0)) {
      if (!me.ups && !me.slid) say(s, 'startled', 2, c.at)
      go(c, s, at(x, base + 2.6, mid), DOWN, 0.34)
    }
    if (cue(0.7)) go(c, s, at(x, base + 6, mid), DOWN, RING.notice - 0.77)
    if (cue(RING.notice - 0.07)) go(c, s, at(x, base + 0.3, mid), DOWN, 0.07)
    if (cue(RING.notice)) {
      press(c, s)
      me.waves.push({ u: x, tick: s.tick })
      say(s, 'clicked', 3, at(x, base, mid))
    }
    // Up and out of the way: from the sill to over the top, for there he comes next, and not through the picture of the lift.
    if (cue(RING.notice + 0.4)) go(c, s, top ? at(x - 10, base + 14, 6) : at(6, LEDGE.v + 13, 2), DOWN, 0.4)
    if (t > RING.notice + 0.8) me.swat = null
  } else if (kind === 'box') {
    const half = BOX.half, from = at(x + half, base + 0.3, LEDGE.w - 2), end = at(x - half, base + 0.3, LEDGE.w + 2)
    if (cue(0)) go(c, s, from, DOWN, 0.3)
    if (cue(0.33)) press(c, s, true)
    if (t >= BOX.draws - 0.05 && t <= BOX.marked + 0.02) {
      const k = clamp((t - BOX.draws) / (BOX.marked - BOX.draws)), wide = Math.max(0.06, half * k)
      c.move = null
      c.at = mix3(from, end, k)
      mark(c, s, w, CUT, { at: at(x + half - wide, LEDGE.v, LEDGE.w), yaw: 0, half: [wide, 2.7], high: 3.4, deep: 2.6, thing: true })
      if (n % 5 === 0 && k < 1) say(s, 'tick', 1, c.at, 0.5 + k * 0.5)
    }
    if (cue(BOX.marked + 0.04)) {
      c.holds = false
      Object.assign(boxOf(c, CUT) ?? {}, { is: 'marked', tick: s.tick })
      say(s, 'marked', 2, c.at)
    }
    const cut = BOX.marked + BOX.notice
    if (cue(cut - 0.45)) go(c, s, at(x - half, base + 4.6, LEDGE.w + 2), DOWN, 0.36)
    if (cue(cut - 0.07)) go(c, s, end, DOWN, 0.07)
    if (cue(cut)) {
      press(c, s)
      erase(c, s, w, CUT, BOX.gone)
    }
    if (cue(cut + 0.5)) go(c, s, at(x - 14, base + 12, 6), DOWN, 0.4)
    if (t > cut + 0.9) me.swat = null
  } else {
    // It means him, comes from outside as fast as it can, and has hit the end of the frame.
    if (cue(0)) go(c, s, at(-LOOK.wide / 2 - 40, LEDGE.v + 9, LEDGE.w), -0.35, 0.4)
    const come = t - 0.4 - END.waits
    if (come >= 0 && !me.stuck) {
      const k = clamp(come / END.comes), d = inEnd(me, s), far = 34 * (1 - k * k)
      c.hand!.deck = { ...d, at: add3(d.at, [far, far * 0.2, 0]), pitch: -0.2 * (1 - k) }
      if (k >= 1) {
        me.stuck = s.tick
        me.swat = null
        say(s, 'splat', 4, STUCK_AT, 1)
      }
    }
  }
}

function runs(me: Finale, s: State): void {
  const it = s.ride as Wheel
  me.waves = me.waves.filter((k) => secs(s, k.tick) * RING.fast < RING.far)
  for (const k of me.waves) {
    const r = 1.2 + secs(s, k.tick) * RING.fast, off = me.near[0] - k.u
    if (k.met || Math.abs(Math.abs(off) - r) > 0.8) continue
    k.met = true
    if (s.fall || s.held) continue
    if (it.air > 4) say(s, 'cleared', 2, it.at, 1)
    else heaves(s, it, off < 0 ? 1 : -1, 0, 1 - (r / RING.far) * 0.6)
  }
}

// ---- he

/** Whoever has come down the glass so often finds ropes along the top: everybody gets there. */
export const ROPES = 3
/** Seconds: onto the middle of the handle; up, the first time and later; and in over the top. */
const UP = { on: 0.45, first: 3.9, later: 2.6, over: 0.7 }
const FALLS = { long: 2.7, by: 46 }
/** From up there he comes down here at the farthest. */
const DOWN_AT = LIFT.u - 13

const wheel = (s: State): Wheel => s.ride as Wheel
/** He stands there, and it is his again. */
export function sets(s: State, p: V3, yaw: number, v = 0): void {
  s.fall = s.rail = s.held = null
  s.act = null
  s.ride = { ...newWheel({ at: p, yaw }), radius: wheel(s).radius, turn: wheel(s).turn, v, help: 40 }
}

export function stepClimb(me: Finale, c: Cursor, s: State, w: World): void {
  opening(me, c, s)
  me.near = uvw(s.fall?.him.at ?? s.ride.at)
  const cut = cutOf(s, CUT), box = boxOf(c, CUT)
  me.cut = cut ? { from: uvw(cut.at)[0] - cut.half[0], to: uvw(cut.at)[0] + cut.half[0], gone: !!cut.gone && !cut.moved } : null
  const [u, v, n] = me.near, gap = me.cut
  // Whoever stands right before it waits for it: it is back as soon as he is not over it, and not only when he has gone away (cursor/boxes.ts).
  if (gap && box?.is === 'gone' && secs(s, box.tick) > BOX.gone && (u < gap.from - 0.3 || u > gap.to + 0.3)) putBack(c, s, CUT)
  KNOBS.forEach((k, i) => {
    const on = me.phase === 'climb' && !s.fall && !wheel(s).air && v > 0 && Math.abs(u - k.u) < 1.9, was = me.down[i]!
    if (on && was < 0.05) say(s, 'knob', 2, at(k.u, LEDGE.v, 0), 1, String(i))
    me.down[i] = was + ((on ? 0.3 : 0) - was) * (on ? 0.35 : 0.12)
  })
  if (!isOpen(me, s)) return
  swats(me, c, s, w)
  runs(me, s)
  if (me.stuck) {
    c.hand!.deck = inEnd(me, s)
    if (s.tick - me.stuck > 60 && Math.round(secs(s, me.stuck) * 60) % 102 === 66) say(s, 'slips', 1, STUCK_AT, 1)
  }
  if (me.phase === 'lifts') return lifts(me, s)
  if (me.phase === 'slides') return slides(me, s)
  if (s.held) return
  if (Math.abs(u - HOME) > 3) me.moved = true
  leads(s, u, v, n)
  if (v > 0) {
    // Between the ropes he does not go over either, whatever he holds down.
    if (me.slid >= ROPES) wheel(s).help = Math.max(wheel(s).help, 2)
    // Off the top, he or his cheese with him on it.
    if (v >= LEDGE.v - (s.fall ? 1.3 : 1.7)) return
    if (me.slid < ROPES) return begin(me, s)
    // Over the rope he has jumped: it has him, and throws him back.
    sets(s, at(clamp(u, LEDGE.to + 3, LEDGE.from - 3), LEDGE.v + 2, LEDGE.w), LEFT, 2)
    say(s, 'boing', 3, s.ride.at, 0.7)
    return
  }
  // Nobody falls out of it down here: whoever has got over its edge all the same is on it again.
  if (v < SILL.v - 3) return sets(s, at(clamp(u, HOME, DOWN_AT), SILL.v + 0.5, SILL.mid), RIGHT)
  if (!s.fall && u > LIFT.u - 2.4 && Math.abs(n - SILL.mid) < 3.4 && !wheel(s).air) {
    me.way = { from: s.ride.at, to: at(LIFT.u, LIFT.low, SILL.mid), long: me.ups ? UP.later : UP.first }
    s.held = FINALE
    to(me, s, 'lifts')
    say(s, 'line', 2, s.ride.at, 0.4)
  }
}

/** Whoever holds W and nothing else is led along the middle of it, as on every road (ride/pull.ts). */
function leads(s: State, u: number, v: number, n: number): void {
  const r = wheel(s), top = v > 0, off = n - (top ? LEDGE.w : SILL.mid)
  if (s.fall || r.air || r.v < 2 || s.input.drive <= 0 || Math.abs(s.input.lean) > 0.1 || Math.abs(off) > 2.4 || Math.abs(u) > 55) return
  const front = (top ? LEFT : RIGHT) + Math.atan2(off, 9) * (top ? -1 : 1), by = wrap(front - r.yaw)
  if (Math.abs(by) < 0.8) r.yaw = wrap(r.yaw + clamp(by * 1.7, -0.62, 0.62) / 60)
}

/** Where the plate is now that he stands on, in metres up and out of the window. */
export function plate(me: Finale, s: State): { v: number; w: number } {
  if (me.phase !== 'lifts' || !me.way) return { v: LIFT.low, w: SILL.mid }
  const t = secs(s, me.tick) - UP.on, { long } = me.way
  return { v: lerp(LIFT.low, LIFT.high, smooth(t / long)), w: lerp(SILL.mid, LEDGE.w, smooth((t - long) / UP.over)) }
}
function lifts(me: Finale, s: State): void {
  const r = wheel(s), t = secs(s, me.tick), { from, long } = me.way!, on = smooth(t / UP.on)
  const p = plate(me, s), o = at(LIFT.u, p.v, p.w)
  // It turns him round on the way: from the front one sees his face.
  const yaw = lerp(RIGHT, LEFT, smooth((t - UP.on) / (long + UP.over * 0.6)))
  Object.assign(r, { at: [lerp(from[0], o[0], on), o[1], lerp(from[2], o[2], on)], yaw, v: r.v * 0.9, vy: 0, side: 0, air: 0, lean: r.lean * 0.88, leanV: 0, up: [0, 1, 0], danger: 0, trouble: 0, crouch: r.crouch * 0.85 })
  r.turn += r.v / 60
  if (s.tick % 14 === 0 && t > UP.on && t < UP.on + long) say(s, 'tick', 1, r.at, 0.4 + 0.5 * smooth(t / long))
  if (t < UP.on + long + UP.over) return
  me.ups++
  me.swats = Math.max(me.swats, 1)
  sets(s, at(LIFT.u, LIFT.high, LEDGE.w), LEFT, 2.5)
  to(me, s, 'climb')
  say(s, 'tk', 1, r.at)
}

/** Down the glass. */
function begin(me: Finale, s: State): void {
  const [u, v] = me.near
  say(s, 'edge', 3, s.ride.at, LEDGE.v - SILL.v)
  me.way = { from: at(clamp(u, -50, 50), Math.min(v, LEDGE.v - 1), 1.3), to: at(Math.min(DOWN_AT, u + FALLS.by), SILL.v, SILL.mid), long: FALLS.long }
  me.slid++
  // What it has done to him it does once more, as far as he is spared nothing (PLAN).
  me.swats = me.stuck ? me.swats : 1
  s.rail = null
  s.held = FINALE
  s.act = { kind: 'wires', tick: s.tick }
  to(me, s, 'slides')
}
function slides(me: Finale, s: State): void {
  const t = secs(s, me.tick), { from, to: end, long } = me.way!, u = clamp(t / long)
  // It sticks, gives way, sticks; and at the bottom he drops off it onto the sill.
  const k = clamp(u / 0.9), down = k * k * 0.55 + k * 0.45 + Math.sin(k * 19) * 0.012 * (1 - k), off = clamp((u - 0.86) / 0.14)
  const x = lerp(from[0], end[0], down), y = lerp(from[1], end[1] + 1.1, down)
  // The button that says Empty stands out of the glass: over that he goes with a bump.
  const [pu, pv] = uvw([x, y, 0]), b = BUTTONS.Empty, out = smooth((b.a + 1.5 - Math.abs(pu - b.u)) / 2) * smooth((b.b + 2.2 - Math.abs(pv - b.v)) / 2.6)
  const p: V3 = [x, y + 1.6 * off * (1 - off), Math.min(lerp(from[2], end[2], off), from[2] - 3.2 * out)]
  const yaw = Math.PI / 2, him = toQuat(leaning(yaw, 0.35 * Math.sin(t * 2.3) * (1 - off)))
  const it: V3 = [p[0] - 2.6 * (1 - off), Math.max(end[1] + 1, p[1] - 3.2 + Math.sin(t * 3) * 0.5), p[2] + (off ? 0 : -0.3)]
  s.fall = {
    kind: 'drop', tick: s.tick - 30, him: { at: p, q: him, v: [0, 0, 0], w: [0, 0, 0] }, thing: { at: it, q: toQuat(leaning(0, 0.1, [0, 1, 0])), v: [0, 0, 0], w: [0, 0, 0] },
    still: LATER, up: LATER, heave: LATER, on: LATER, alone: { yaw, lean: 0, turn: t * 9, v: 0, coin: LATER }, from: { at: from, yaw }, wet: false,
  }
  s.ride.at = [p[0], p[1] - 0.6, p[2]]
  if (s.tick % 11 === 0 && u < 0.85) say(s, 'squeegee', 1, p, 0.5 + 0.5 * u)
  if (u < 1) return
  sets(s, end, RIGHT, 1.5)
  to(me, s, 'climb')
  say(s, 'plop', 2, end)
}

/** Nothing of it is left behind. */
export const clears = (c: Cursor, s: State): void => drop(c, s, CUT)
