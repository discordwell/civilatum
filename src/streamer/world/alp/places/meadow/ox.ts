import { add, atIn, clamp, cross, dot, hex, Sink, smooth, sub, turned, unit, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { headAt } from '../../../cast/craft/alive'
import { sculpt } from '../../../cast/craft/figure'
import { figuresIn, fleshed } from '../../../cast/craft/flesh'
import { oxen, type Leg } from '../../../cast/figures/ox'
import { at, sized } from '../../../cast/paint'
import { soft } from '../../../fx/memory'
import { say } from '../../../ride/moments'
import type { Actor, Shot, Site, State } from '../../../types'
import { BELLS, type BellMe } from '../../bells'
import { ALP } from '../../stuff'
import { GREG } from './plan'

// Greg as he lies here until the job `folk1` hands in the real one (alp/folk/greg.ts): the ox of the island, in the colours of an ox and as large as one, legs under him, chewing. What the meadow needs of him is below and holds for the other one too:
// where the crest of his back runs, where the strap lies over his neck, and where his bell hangs.

/** So many times the ox of the island: his back is 17 m up. So much lower lies his belly than when he stands. */
const K = 7.5, LOW = 0.36
const PAINTS: readonly (RGB | undefined)[] = [0x74351d, 0x9c6a42, 0x3a2119, 0x7d5a52, 0xe6d8bd, 0x74351d, 0xcdbb93, 0xc79a3c, 0x74351d, 0xe6d8bd].map(hex)
/** The lie of the land under him: his head is lower than his rump. */
const TILT = 0.105
export interface GregMe {
  /** How far his head is turned, to his left, and up, and where it is going; in radians. */
  turn: number; nod: number; to: number; up: number
  /** Until which tick he looks at the mouse: his bell has rung, or somebody has fallen off him. */
  sees: number; rang: number
  /** Ticks until he has a mouthful to swallow, and one sees him stop. */
  chews: number
  ears: number
  now: number
}
export const gregFrame = (site: Pick<Site, 'land'>): Frame => {
  const [x, z] = GREG.at, f = turned([x, 0, z], GREG.yaw, 0, -TILT), y = (site.land(x + 12 * Math.cos(GREG.yaw), z - 12 * Math.sin(GREG.yaw)) + 77.4) / 2
  return { ...f, o: [x, y, z] }
}
const p = (x: number, y: number, z: number): V3 => [x, y - LOW, z]
function legs(f: Frame): [Leg, Leg, Leg, Leg] {
  const leg = (hip: V3, knee: V3, hoof: V3, turn: number, side: number): Leg => ({ hip: atIn(f, [hip[0], hip[1], hip[2] * side]), knee: atIn(f, [knee[0], knee[1], knee[2] * side]), hoof: at(f, [hoof[0], hoof[1], hoof[2] * side], turn * side, 0, 0) })
  const fore = (s: number) => leg(p(0.72, 0.95, 0.68), p(1.42, 0.62, 0.86), [0.82, 0.02, 1], -0.25, s), hind = (s: number) => leg(p(-0.95, 1.05, 0.72), p(-0.1, 0.72, 1.2), [-0.66, 0.02, 1.26], -0.15, s)
  return [fore(1), fore(-1), hind(1), hind(-1)]
}
const HEAD: V3 = [1.74, 1.98, 0]
/** Draws him; returns his head and his jaw. */
export function greg(sink: Sink, o: Frame, me: Pick<GregMe, 'turn' | 'nod' | 'chews' | 'ears' | 'now'>, live?: { him: V3 | null }): { head: Frame; jaw: Frame } {
  const f = sized(o, K), t = me.now / 60, breath = Math.sin(t * 1.15), lick = Math.sin(t * 0.8) * 0.5 + Math.sin(t * 0.37)
  const c = Math.cos(me.turn), s = Math.sin(me.turn)
  const head = at(f, [HEAD[0] - 0.42 * (1 - c), HEAD[1] + 0.025 * breath, HEAD[2] - 0.42 * s], me.turn, 0, me.nod)
  const go = me.chews > 0 ? 0 : t * 3.6, k = 1 + 0.012 * breath
  return oxen(sink, {
    body: sized(at(f, p(-0.2, 1.5, 0)), [1, k, k]), head, legs: legs(f), chew: me.chews > 0 ? 0.06 : 0.3 + 0.34 * Math.sin(go), ears: me.ears,
    // It lies along his flank, and its end strikes at what sits there.
    tail: [atIn(f, p(-2, 1.55, 0.1)), atIn(f, p(-2.2, 0.85, 0.75)), atIn(f, [-1.62 + 0.1 * lick, 0.32 + 0.24 * Math.max(0, lick), 1.45])],
    mien: { paints: PAINTS, seed: 1, shut: me.nod < -0.3 ? 0.35 : 0.42 + 0.1 * Math.sin(t * 0.21), gaze: live ? undefined : [0, 0] },
    live: live ? { now: t, seed: 1, him: live.him, me: PAINTS } : undefined,
  })
}
const REST = { turn: 0.12, nod: -0.04, chews: 1, ears: 0, now: 0 }

/** How far his skin is from a line through him: at `along` metres of his own length, for so many directions round it, from his crest (0) over his right side. */
function girth(hull: Sink, f: Frame, along: number, mid: number, ways: readonly number[]): V3[] {
  const o = atIn(f, [along, mid, 0]), d = hull.data, far = ways.map(() => 0)
  for (let i = 0; i < hull.n; i += 10) {
    const v = sub([d[i]!, d[i + 1]!, d[i + 2]!], o)
    if (Math.abs(dot(v, f.x)) > 1.3) continue
    const y = dot(v, f.y), z = dot(v, f.z), a = Math.atan2(z, y), r = Math.hypot(y, z)
    ways.forEach((w, k) => { if (Math.abs(a - w) < 0.2 && r > far[k]!) far[k] = r })
  }
  return ways.map((w, k) => add(add(o, f.y, Math.cos(w) * far[k]!), f.z, Math.sin(w) * far[k]!))
}

/** What the place needs to know of him: the crest of his back from his rump to his neck, and the strap over his neck, from its top down his right side to where the bell hangs. */
export interface Lie { frame: Frame; hull: Sink; crest: V3[]; strap: V3[]; other: V3[]; nostrils: V3 }
export function* lie(site: Pick<Site, 'land'>): Generator<void, Lie> {
  const frame = gregFrame(site), raw = new Sink()
  greg(raw, frame, REST)
  for (const it of figuresIn(raw)) yield* sculpt(it, 1)
  const hull = new Sink(), made = fleshed(raw)
  hull.data = made.data.slice(0, made.n)
  hull.n = made.n
  yield
  const crest = Array.from({ length: 13 }, (_, i) => girth(hull, frame, -13.6 + i * 1.86, 6, [0])[0]!)
  // The strap lies where his neck is thinnest behind the ears.
  const NECK = 8.7, down = [0, 0.35, 0.7, 1.05, 1.4, 1.75, 2.1], strap = girth(hull, frame, NECK, 9, down), other = girth(hull, frame, NECK, 9, down.map((a) => -a))
  return { frame, hull, crest, strap, other, nostrils: atIn(sized(frame, K), [3.1, 1.6, 0]) }
}

const LEATHER = hex(0x5a3a22), DARK = hex(0x2f1f14), BRASS = hex(0xc79a3c)
/** A strap as broad as he is long, stiff, with a line of brass studs along its middle. */
export function strap(sink: Sink, { frame: f, strap, other }: Lie): void {
  const line = [...other.slice(1).reverse(), ...strap], half = 1.15
  const out = line.map((q, i) => unit(cross(unit(sub(line[Math.min(i + 1, line.length - 1)]!, line[Math.max(i - 1, 0)]!)), f.x)))
  const at_ = (i: number, x: number, up: number): V3 => add(add(line[i]!, f.x, x), out[i]!, up)
  for (let i = 1; i < line.length; i++) {
    for (const [x0, x1, u, c] of [[-half, half, 0.34, LEATHER], [-half, -half + 0.14, 0.42, DARK], [half - 0.14, half, 0.42, DARK]] as const) {
      sink.quad(at_(i - 1, x0, u), at_(i - 1, x1, u), at_(i, x1, u), at_(i, x0, u), out[i]!, c, ALP.wool)
      sink.quad(at_(i - 1, x1, u), at_(i - 1, x1, 0), at_(i, x1, 0), at_(i, x1, u), f.x, DARK, ALP.wool)
      sink.quad(at_(i - 1, x0, 0), at_(i - 1, x0, u), at_(i, x0, u), at_(i, x0, 0), [-f.x[0], -f.x[1], -f.x[2]], DARK, ALP.wool)
    }
    for (const u of [0.25, 0.75]) {
      const o = add(at_(i - 1, 0, 0.36), sub(at_(i, 0, 0.36), at_(i - 1, 0, 0.36)), u), n = out[i]!
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2, t = unit(cross(n, f.x)), rim = (w: number): V3 => add(add(o, f.x, Math.cos(w) * 0.24), t, Math.sin(w) * 0.24), tip = add(o, n, 0.16)
        sink.room(3)
        for (const [q, m] of [[rim(a), a], [rim(b), b], [tip, -1]] as const) { const v = m < 0 ? n : unit(add(add(n, f.x, Math.cos(m)), t, Math.sin(m))); sink.corner(q[0], q[1], q[2], v[0], v[1], v[2], BRASS, ALP.brass) }
      }
    }
  }
}

const LOOKS = 60 * 7
export const GREG_ID = 'meadow.greg'
export function gregLives(l: Lie): Actor<GregMe> {
  const f = l.frame, K_ = sized(f, K)
  return {
    id: GREG_ID, at: f.o, wakes: 300, seen: 560, hears: 60,
    begin: () => ({ turn: 0.12, nod: -0.04, to: 0.12, up: -0.04, sees: 0, rang: 0, chews: 0, ears: 0, now: 0 }),
    step(me, s) {
      me.now = s.tick
      const bell = s.cast[`${BELLS}greg`] as BellMe | undefined
      if (bell && bell.rang > me.rang) {
        me.rang = bell.rang
        me.sees = s.tick + 70 + LOOKS
      }
      const him = headAt(s), v = sub(him, K_.o), x = dot(v, f.x), z = dot(v, f.z), far = Math.hypot(...v)
      const since = s.tick - me.rang
      // First the bell, then a while nothing at all, and then all of him turns round.
      if (me.sees > s.tick && (!me.rang || since > 70)) {
        me.to = clamp(Math.atan2(-z, x - 12), -1.9, 1.9)
        me.up = clamp(-0.1 + (him[1] - f.o[1] - 13) * 0.03, -0.42, 0.2)
      } else if (s.tick % 420 < 2) {
        me.to = 0.12 + 0.3 * Math.sin(s.tick * 0.013)
        me.up = -0.04 + 0.06 * Math.sin(s.tick * 0.007)
      }
      me.turn += (me.to - me.turn) * 0.018
      me.nod += (me.up - me.nod) * 0.02
      // He stops chewing now and then, and one waits; and while he looks at somebody.
      me.chews = me.sees > s.tick && since > 40 ? 20 : s.tick % 900 < 170 ? 1 : 0
      me.ears += ((far < 40 && s.ride.v > 4 ? 0.7 : 0) - me.ears) * 0.05
    },
    heard: (me) => { me.ears = 1 },
    draw(me, sink, s, shot) {
      const { head } = greg(sink, f, me, { him: Math.hypot(...sub(headAt(s), f.o)) < 60 || me.sees > s.tick ? headAt(s) : null })
      steam(head, me, s, shot)
    },
  }
}
/** What he breathes in the cold: two puffs out of his nose, every five and a half seconds, slowly up into the sun. */
function steam(head: Frame, me: GregMe, s: State, shot: Shot): void {
  if (Math.hypot(...sub(shot.at, head.o)) > 190) return
  const cold = clamp(1.25 - Math.abs(((s.game as { hour?: number } | null)?.hour ?? 0) - 0.4) * -2.2 - 0.85, 0.35, 1), round = 5.46
  for (let n = 0; n < 16; n++) {
    const age = ((s.tick / 60 - n * 0.075) % round + round) % round, u = age / 3.4
    if (u > 1) continue
    const side = n % 2 ? 1 : -1, o = atIn(head, [1.4, -0.25, 0.33 * side]), out = atIn(head, [2.4, -0.62, 0.62 * side]), way = sub(out, o), far = 1 - (1 - u) ** 2.4
    const at_: V3 = [o[0] + way[0] * far * 0.75 + 0.8 * age * 0.84, o[1] + way[1] * far * 0.7 + 0.5 * age + 0.42 * age * age, o[2] + way[2] * far * 0.75 + 0.8 * age * 0.54]
    soft({ at: at_, size: 0.5 + 2.6 * Math.sqrt(u) + 0.15 * (n % 3), tint: [0.86, 0.88, 0.92], thick: 0.34 * cold * smooth(u * 9) * (1 - u) ** 1.3, odd: (n * 0.37 + Math.floor(s.tick / 60 / round) * 0.13) % 1 })
  }
}
/** Somebody has come off him and lies in the clover: he looks. */
export const seesHim = (s: State, ticks = LOOKS): void => {
  const me = s.cast[GREG_ID] as GregMe | undefined
  if (me && me.sees < s.tick) {
    me.sees = s.tick + ticks
    say(s, 'moo', 1, s.ride.at, 0.3, 'greg')
  }
}
