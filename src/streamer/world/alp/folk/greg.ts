import { add, atIn, box, clamp, cross, dice, hex, mix3, Sink, sub, turned, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { through } from '../../cast/craft/clay'
import { soft } from '../../fx/memory'
import { mix, rise } from '../../land/noise'
import { lastSaid, say } from '../../ride/moments'
import { both } from '../../ride/compose'
import type { Actor, Body, Paint, Site, State } from '../../types'
import { bell } from '../bells'
import type { Sown } from '../flora/sown'
import { drawGreg, eyeIn, gregSolid, HOOK, legsSeen, TAIL, topAt, type GregPose } from './shapes/ox'

// Greg. He lies, he chews, he looks. What he looks like is in shapes/ox.ts.
//
//   ...gregsBank(GREG)                               in the place, its `land`, `paint` and `flora`: the bank behind him, over which one gets to his tail
//   layGreg(site, GREG)                              in its `build`: he himself, what one can stand on, the way over his back, the bell, the eye for his look
//
// or `site.actor(greg({ at, yaw }))`, him alone.

/** Where he lies, the ground under his middle, and which way he looks. */
export interface Lies { at: V3; yaw: number }
const ID = 'greg'
const frameOf = ({ at, yaw }: Lies): Frame => turned(at, yaw)
const inside = ({ at, yaw }: Lies, x: number, z: number): [along: number, aside: number] => { const dx = x - at[0], dz = z - at[2]; return [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)] }

/** Along him: how high the bank is, and where its crest runs beside his middle. A gentle way up, and from there on it carries his tail as far as his rump. */
const CREST: readonly (readonly [along: number, high: number, aside: number])[] = [[-64, 0, 0.8], [-60, 0.4, 0.8], [-33, 7.75, 0.6], [-30, 8.75, 1.1], [-26, 10.15, 1.3], [-21.6, 11.9, 0.7], [-17.4, 13.3, 0.2], [0, 13.3, 0]]
function crest(a: number): readonly [high: number, aside: number] {
  let i = 1
  while (i < CREST.length - 1 && CREST[i]![0] < a) i++
  const [[p, h, c], [q, k, d]] = [CREST[i - 1]!, CREST[i]!], u = clamp((a - p) / (q - p))
  return [h + (k - h) * u, c + (d - c) * u]
}
/** From 1 down to 0 as straight as can be: a slope that is nowhere much steeper than it has to be. */
const falls = (from: number, to: number, v: number): number => { const u = clamp((v - from) / (to - from)); return 1 - (u < 0.12 ? (u * u) / 0.2112 : u > 0.88 ? 1 - ((1 - u) * (1 - u)) / 0.2112 : (u - 0.06) / 0.88) }
/** The bank he leans on with his back end: thirteen metres of turf, broad enough for whoever does not look. Then comes his tail. */
export const gregsBank = (g: Lies) => {
  const high = (x: number, z: number): number => {
    const [a, c] = inside(g, x, z)
    if (a < -64 || a > 0 || Math.abs(c) > 36) return 0
    const [top, middle] = crest(a), aside = c - middle
    // Beside him it ends sooner, for there lie his legs.
    return top * falls(3.4, 26 - 9 * rise(-34, -17, a), Math.abs(aside)) * falls(-16 - 5.5 * rise(2, 10, Math.abs(aside)), -5 - 6.5 * rise(2, 10, Math.abs(aside)), a)
  }
  const [mx, mz] = [g.at[0] - Math.cos(g.yaw) * 36, g.at[2] + Math.sin(g.yaw) * 36], way = (a: number, c = crest(a)[1]): readonly [number, number] => { const [cy, sy] = [Math.cos(g.yaw), Math.sin(g.yaw)]; return [g.at[0] + cy * a + sy * c, g.at[2] - sy * a + cy * c] }
  return {
    land: (x: number, z: number, y: number): number => { const h = high(x, z); return h ? Math.max(y, y + (g.at[1] + h - y) * clamp(h / 2)) : y },
    /** It is turf to its foot, however steep. */
    paint: (x: number, z: number): Paint | null => (high(x, z) > 0.15 ? { floor: 'grass', tint: [0.38, 0.57, 0.21] } : null),
    /** An ox keeps the grass short as far as he can reach, and where he lies it is flat; up on the bank it is sheep's turf, with thyme and daisies. */
    flora: [
      { at: [mx, mz], size: 25, soft: 7, grass: 0.8, thick: 1, flowers: 0.5 }, { at: [g.at[0], g.at[2]], size: 31, soft: 8, grass: 0.8, thick: 1, flowers: 0.5 },
      { at: way(-40), size: 2.4, soft: 1.5, along: [way(-62), way(-46), way(-30), way(-19)], grass: 0.5, thick: 0.8, flowers: 0.3 }, { at: [g.at[0], g.at[2]], size: [15, 7.5], yaw: g.yaw, soft: 3, grass: 0.4, thick: 0.7, flowers: 0.1 },
    ] as readonly Sown[],
  }
}

const T = { chew: 54, swallow: 170, round: 210, stares: 300, back: 170, /** Once he looks at whoever rang, one sees that eye from his cheek, so many ticks on and for so long; and in it he shuts his eyes once, slowly: then, and it takes so long down and so long up again. */ eye: 15, sees: 108, shuts: 99, lids: 18 }
/** From the bell on until he turns away again. */
const LOOKED = 45 + T.round + T.stares + 30
interface Me {
  /** His jaw: how far this mouthful is chewed, to which side; and the tick until which he has stopped. */
  chews: number; side: 1 | -1; stops: number; left: number
  /** Where his head is, and his ears. */
  turn: number; nod: number; earR: number; earL: number
  /** The tick when the last fly sat down, and where: his right flank, his left, his back. */
  fly: number; where: 0 | 1 | 2
  /** The tick when somebody last squeaked near him. */
  hears: number
  /** The tick when his bell last rang, and to which side he looks; and from where one looks at his eye then (cheekOf). */
  rang: number; to: 1 | -1; cheek?: number
  /** Somebody rolls on him: where along his back, and how long that is ago. */
  on: number; at: number
  t: number
  /** What somebody who directs him wants of him (`directs`); in everything else he is as ever. */
  pose?: GregPose
}
/** So many ticks after it has rung that begins, and is over. */
const LOOKS = 45 + T.round + T.eye, MEETS = 130
export const SEEN = LOOKS + T.sees
/** In and out: longer out than in. */
const breathes = (t: number): number => Math.sin(t * 0.0185 + 0.4 * Math.sin(t * 0.0185))
const LIFT = 0.17
/** So far he can turn his head: round along his own shoulder, as an ox does who licks his back, until he has whoever sits on his neck before both his eyes. */
const AROUND = 2.96
/** How far he has turned round to whoever rang, 0 to 1. */
function looks(me: Me, t: number): number {
  if (!me.rang) return 0
  const since = t - me.rang - 45
  return since < 0 ? 0 : rise(0, T.round, since) * (1 - rise(T.round + T.stares, T.round + T.stares + T.back, since))
}
const shiver = (since: number): number => (since < 0 || since > 26 ? 0 : 0.17 * Math.sin(since * 1.9) * (1 - since / 26))

/** While he looks at whoever sits on him he had stopped in the middle of a mouthful, and wore that one grin for a second and a half: a mask (an art director, 2027-01-02). `grins`: so many ticks after it has rung his mouth opens, and again; `opens`: as long as it takes each way, and `holds`. In between he chews on, `small`. */
const FACE = { grins: [232, 430], opens: 16, holds: 46, small: 0.4, /** He blinks once in so many ticks, and it takes so long; and an ear of his flicks, now the one and now the other, whoever is there or not. */ blinks: 170, shuts: 12, flicks: 88, flick: 17, /** And with his jaw all of his head goes, up and down and from side to side, in radians. */ nods: 0.035, sways: 0.05 } as const
const grins = (since: number): number => Math.max(...FACE.grins.map((from) => rise(from, from + FACE.opens, since) * (1 - rise(from + FACE.opens + FACE.holds, from + 2 * FACE.opens + FACE.holds, since))))
/** Once in each stretch of `every` ticks, never at the same distance: 0 to 1 and back, `long` ticks. */
const nowAndThen = (t: number, every: number, long: number): number => { const nth = Math.floor(t / every), u = (t - (nth + 0.1 + 0.75 * dice(nth * 1.7 + every)) * every) / long; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0 }

/** `solid`: for whoever rides on him, and not for the eye. His head goes along with his jaw only for the eye, or the ride by itself goes another way with every change of that. */
function poseOf(me: Me, t: number, solid = false): GregPose {
  const u = me.stops > t ? 0 : (me.chews % T.chew) / T.chew, round = looks(me, t), turned_ = Math.min(1, round * 3), ear = Math.floor(t / FACE.flicks) % 2, flick = nowAndThen(t, FACE.flicks, FACE.flick), pricks = rise(0, 7, t - me.hears) * (1 - rise(80, 130, t - me.hears)), fly = t - me.fly, strike = clamp((fly - 14) / 7) * clamp((44 - fly) / 20)
  // Down, over to the side, and closed again on its way back.
  const goesOn = (t / T.chew) * Math.PI * 2, grin = grins(t - me.rang), chews = (u_: number): number => Math.max(0, Math.sin(u_))
  const open = mix(chews(u * Math.PI * 2), Math.max(grin, FACE.small * chews(goesOn)), turned_), slide = mix(Math.sin(u * Math.PI * 2 - 0.9) * (me.stops > t ? 0 : 1), 0.5 * (1 - grin) * Math.sin(goesOn - 0.9), turned_) * me.side
  const swallows = me.stops > t ? Math.sin(clamp((me.stops - t - 20) / 60) * Math.PI) : 0
  return {
    now: t / 60, breath: breathes(t), chew: 0.15 * swallows + open, slide,
    turn: me.turn * (1 - round) + round * AROUND * me.to, nod: me.nod * (1 - round) - 0.12 * swallows + 0.46 * round + (solid ? 0 : FACE.nods * mix(Math.sin(u * Math.PI * 2), Math.sin(goesOn), turned_)), tilt: 0.06 * round * me.to + FACE.sways * turned_ * Math.sin(goesOn * 0.5 + 0.6),
    // To look at him he opens his eyes a little more; and once, in the middle of it, he shuts them slowly.
    lids: Math.max(0.5 - 0.4 * round - 0.26 * pricks * (1 - round) + 0.75 * round * Math.max(0, 1 - Math.abs(t - me.rang - 45 - T.round - T.shuts) / T.lids), 0.95 * Math.sqrt(nowAndThen(t, FACE.blinks, FACE.shuts))),
    left: -0.35 * round * me.to, up: 0.3 * round, earR: me.earR * (1 - pricks) + 1.15 * pricks + 0.35 * shiver(fly - 4) - (ear ? 1.1 * flick : 0), earL: me.earL * (1 - pricks) + 1.15 * pricks - 0.35 * shiver(fly - 9) - (ear ? 0 : 1.1 * flick), hang: 0.25 * (1 - round) * (1 - pricks) - 0.3 * pricks,
    shiverR: me.where === 0 ? shiver(fly) : 0, shiverL: me.where === 1 ? shiver(fly) : 0, shiverB: me.where === 2 ? shiver(fly) : t - me.on < 8 ? 0.06 * Math.sin(t * 1.7) : 0,
    tail: strike * 1.5, swing: strike * (me.where === 1 ? 1 : -1) * 1.3 * Math.sin(clamp((fly - 14) / 30) * Math.PI), ring: 0.05 * Math.sin(t * 0.09) + 0.22 * open * Math.sin(t * 0.21),
    ...me.pose,
  }
}
/** Along his spine, every metre and a third: where, how high he is there, and how large the ball is that carries one, so large that nothing of it is felt, and never so large that it stands out over his back before or behind (it had thrown
 * whoever came up over the rump). */
const SPINE = Array.from({ length: 13 }, (_, i) => {
  const x = -11 + i * 1.3, y = topAt(x)
  let r = 6.4
  while (r > 1.2 && [-4, -3, -2, -1, 1, 2, 3, 4].some((d) => Math.abs(d) < r && y - r + Math.sqrt(r * r - d * d) > topAt(x + d) + 0.03)) r -= 0.2
  return [x, y, r] as const
})
/** One line from the end of his tail, which comes up out of the turf, over his rump, as high as a wheel stands on it: each point, and half as wide as one can stand there. */
const RIBBON: readonly (readonly [p: V3, half: number])[] = (() => {
  const own = [...TAIL].reverse().map(([p, r], i): [V3, number] => [add(p, [0, 1, 0], i ? r * 0.8 : -0.4), Math.max(0.8, r * 0.85)]), over = [-12.4, -11, -9.6].map((x): [V3, number] => [[x, topAt(x) - 0.12, 0], 2.4]), all = [...own, ...over], line = through(all.map(([p]) => p))
  return Array.from({ length: 41 }, (_, i) => { const u = i / 40, at = u * (all.length - 1), k = Math.min(all.length - 2, Math.floor(at)); return [line(u), all[k]![1] + (all[k + 1]![1] - all[k]![1]) * (at - k)] as const })
})()

export function greg(g: Lies): Actor<Me> {
  const f = frameOf(g), legs: readonly Body[] = legsSeen(f).map((b) => ({ shape: 'box', ...b, floor: 'cloth' }))
  return {
    id: ID, at: add(g.at, [0, 12, 0]), wakes: 320, seen: 900,
    begin: () => ({ chews: 0, side: 1, stops: 0, left: 24, turn: 0, nod: 0, earR: 0, earL: 0, fly: -999, where: 0, hears: -999, rang: 0, to: 1, on: -999, at: 0, t: 0 }),
    step(me, s) {
      me.t = s.tick
      const [a, c] = inside(g, s.ride.at[0], s.ride.at[2]), up = s.ride.at[1] - g.at[1], him = Math.hypot(a, c), round = looks(me, s.tick)
      // He chews; after so many he stops, and one waits; then it comes up again, and he goes on, on the other side.
      if (me.stops <= s.tick && round < 0.05 && !(me.rang && s.tick - me.rang < 60)) {
        if (++me.chews % T.chew === 0 && --me.left <= 0) {
          Object.assign(me, { stops: s.tick + T.swallow, left: 22 + Math.floor(dice(s.tick) * 16), side: -me.side })
          if (him < 60) say(s, 'swallows', 1, atIn(f, [16, 15, 0]))
        } else if (me.chews % T.chew === 20 && him < 34) say(s, 'chews', 1, atIn(f, [19, 16, 0]), 0.6)
      }
      // In, and out, as his side goes up and down.
      if (him < 70 && breathes(s.tick) >= breathes(s.tick - 1) && breathes(s.tick - 1) < breathes(s.tick - 2)) say(s, 'breathes', 1, atIn(f, [24, 12, 0]), 0.8)
      // A fly sits down.
      if (s.tick - me.fly > 330 && dice(s.tick * 0.37 + s.seed) < 0.004) {
        Object.assign(me, { fly: s.tick, where: up > 8 && Math.abs(c) < 6 ? 2 : c > 0 ? 0 : 1 })
        if (him < 70) say(s, 'swish', 1, atIn(f, [-16, 14, 0]), 0.7)
      }
      const rides = up > 9 && Math.abs(c) < 6.5 && a > -16 && a < 9 && !s.fall
      if (rides) {
        // Where the wheel goes the skin runs before it.
        if (s.tick - me.on > 90) say(s, 'warm-back', 1, s.ride.at)
        Object.assign(me, { on: s.tick, at: a })
      }
      // Once it has rung nobody rolls on over his neck before he has been looked at: with W held he comes to rest at the strap, and whoever steers there goes at a walk. (A wall had turned him along itself and down the side.)
      // S, and he is free. He is not stuck either: the engine had fetched whoever pushed on for five seconds.
      // And from when that head comes round until one has seen his eye he holds his place, whichever way he steers: he had rolled out of the picture, or before the ox's nose.
      const since = s.tick - me.rang, meets = me.rang > 0 && since > MEETS && since < SEEN && a > -3
      if (rides && s.ride.kind === 'wheel' && me.rang && since < LOOKED && (meets || a > 1) && s.input.drive >= 0) {
        s.ride.v = meets ? clamp(s.ride.v, -0.2, 0.2) : Math.min(s.ride.v, s.input.lean ? 0.9 : Math.cos(s.ride.yaw - g.yaw) > 0.6 ? Math.max(0, (4.6 - a) * 2.4) : 0.9)
        s.ride.stuck = 0
      }
      // One ear each for whatever makes a noise; his head follows only so far.
      const near = him < 46 && Math.hypot(s.ride.v, s.ride.vy) > 0.6, side = Math.atan2(-c, a - 14), ease = (v: number, to: number, k: number) => v + (to - v) * k
      me.earR = ease(me.earR, near ? clamp(Math.cos(side + 1.2) * 1.1, -1, 1) : 0.1 * Math.sin(s.tick * 0.011), 0.09)
      me.earL = ease(me.earL, near ? clamp(Math.cos(side - 1.2) * 1.1, -1, 1) : 0.1 * Math.sin(s.tick * 0.013 + 2), 0.09)
      me.turn = ease(me.turn, near && !rides ? clamp(side, -0.5, 0.5) : 0.12 * Math.sin(s.tick * 0.0031), 0.012)
      me.nod = ease(me.nod, near && !rides && up < 8 ? -0.16 : 0.05 * Math.sin(s.tick * 0.0043), 0.012)
      const rung = lastSaid(s, 'bell', ID)
      if (rung && rung.tick > me.rang && looks(me, s.tick) === 0) Object.assign(me, { rang: rung.tick, to: c < -5 ? 1 : -1, cheek: 0 })
      if (me.rang && s.tick === me.rang + LOOKS) me.cheek = cheekOf(s, g, me.to)
    },
    // He stops chewing, both ears come up, and his eyes open half as far again: for an ox that is a lot.
    heard(me, s) { me.stops = Math.max(me.stops, s.tick + 130); me.hears = s.tick }, hears: 44,
    draw(me, sink, s) {
      drawGreg(sink, f, poseOf(me, s.tick))
      steam(noseOf(g, me, s.tick), s.tick)
      flyOf(me, s, f, sink)
    },
    body(me) {
      const lifts = LIFT * breathes(me.t), v: V3 = [0, LIFT * (breathes(me.t + 1) - breathes(me.t)) * 60, 0], round = looks(me, me.t)
      const out: Body[] = SPINE.map(([x, y, r]) => ({ shape: 'ball', f: turned(atIn(f, [x, y + lifts - r - 0.04 - (me.t - me.on < 20 ? 0.1 * clamp(1 - Math.abs(x - me.at) / 2.5) : 0), 0]), g.yaw), half: [r, r, r], floor: 'cloth', v }))
      // Neck and head, wherever they are.
      const [neck, throat, poll, nose] = bones(poseOf(me, me.t, true))
      const between = (a: V3, b: V3, u: number): V3 => add(a, sub(b, a), u)
      for (const [q, r] of [[between(neck, throat, 0.35), 3], [between(neck, throat, 1), 2.6], [between(poll, nose, 0.05), 2.3], [between(poll, nose, 0.45), 1.8], [between(poll, nose, 0.85), 1.4]] as const) out.push({ shape: 'ball', f: turned(atIn(f, q), g.yaw), half: [r, r, r], floor: 'cloth' })
      return out
    },
    // For the lens: his legs as thick as they are drawn, and the bell under his throat.
    hides(me) {
      const { at, yaw } = hangsAt(g, me, me.t)
      return [...legs, { shape: 'box', f: turned(add(at, [0, -BELL / 2, 0]), yaw), half: [BELL * 0.5, BELL * 0.55, BELL * 0.5], floor: 'metal' }]
    },
    where: () => add(g.at, [0, 12, 0]),
  }
}
/** For a picture that somebody directs (launch/steam/Reveal.tsx): he is awake in it, and holds himself so. */
export function directs(s: State, pose: GregPose): void {
  const me = s.cast[ID] as Me | undefined
  if (me) Object.assign(me, { t: s.tick, pose })
}
/** Where his neck begins and bends, his poll and his nose, from the ground under him, as shapes/ox.ts draws them: without a picture. */
export function bones({ turn = 0, nod = 0 }: GregPose): [V3, V3, V3, V3] {
  const on = (o: V3, a: number, along: number, up: number): V3 => [o[0] + Math.cos(turn * a) * along, o[1] + up, o[2] - Math.sin(turn * a) * along]
  const neck: V3 = [7.4, 14.6, 0], throat = on(neck, 0.3, 3.5, 2.6 + 0.9 * nod), poll = on(throat, 0.63, 3, 2.3 + 1.7 * nod)
  return [neck, throat, poll, on(poll, 1, 7.4, -4.4 + 7 * nod)]
}
const scratch = new Sink()
/** One of his eyes as he holds his head now, 1 his right: where it is, and which way it looks. */
export function eyeNow(s: State, g: Lies, k: 1 | -1): { at: V3; out: V3 } {
  const me = s.cast[ID] as Me | undefined
  scratch.clear()
  return eyeIn(drawGreg(scratch, frameOf(g), me ? poseOf(me, s.tick) : {}).head, k)
}
/** His nose, and the way it points. */
function noseOf(g: Lies, me: Me, t: number): Frame {
  const p = poseOf(me, t), nose = bones(p)[3]
  return turned(atIn(frameOf(g), nose), g.yaw + (p.turn ?? 0), 0, (p.nod ?? 0) - 0.5)
}
/** What he breathes out stands in the cold before him. */
function steam(nose: Frame, t: number): void {
  for (let i = 0; i < 9; i++) {
    const born = Math.floor((t - i * 13) / 13) * 13, age = (t - born) / 60, out = -(breathes(born + 1) - breathes(born)) * 60
    if (out < 0.25 || age > 1.9) continue
    const k = i % 2 ? 1 : -1, way = add(mix3(nose.x, [0, -1, 0], 0.3), nose.z, 0.35 * k), far = 3.4 * (1 - Math.exp(-age * 1.3))
    soft({ at: add(add(add(nose.o, nose.z, 0.9 * k), way, far), [0, 1, 0], 0.55 * age * age), size: 0.35 + 1.5 * age, tint: [0.96, 0.97, 1], thick: 0.34 * out * (1 - age / 1.9) ** 1.5, odd: dice(born) })
  }
}
const HIDE = hex(0x874e2c)
const FLY = hex(0x1b1a1e), GLASS = hex(0xb8c0cc)
/** A fly, no larger than his hand: round and round, sits, and is gone when the skin moves. */
function flyOf(me: Me, s: State, f: Frame, sink: Parameters<Actor['draw']>[1]): void {
  const since = s.tick - me.fly + 40
  if (since < 0 || since > 130) return
  const on: V3 = me.where === 2 ? [-3, 17.6, 0.6] : [-3.5, 12, me.where ? -7.2 : 7.2], far = since < 40 ? 1 - since / 40 : clamp((since - 46) / 70) * 1.6, a = since * 0.31
  const o = atIn(f, add(on, [Math.cos(a) * 5 * far, 4 * far * far + 0.5 * Math.sin(a * 1.7) * far, (Math.sin(a) * 4 + (me.where === 1 ? -4 : 4)) * far])), b = turned(o, a + 1.5), flap = far ? Math.sin(s.tick * 2.6) : 0
  box(sink, b, [0.13, 0.055, 0.06], FLY, 0)
  for (const k of [1, -1]) sink.quad(atIn(b, [0.05, 0.05, 0.04 * k]), atIn(b, [-0.16, 0.06 + 0.1 * flap, 0.05 * k]), atIn(b, [-0.15, 0.06 + 0.12 * flap, 0.19 * k]), atIn(b, [0.02, 0.05 + 0.1 * flap, 0.16 * k]), [0, 1, 0], GLASS, 0)
}

/** Where one looks at his eye from: so far from it, in metres, so far round from where it looks, in radians, towards his ear if whoever rides stands before his nose, and towards his nose if he has come as far as his cheek; and so much higher; so much of the picture is his who rides. He is no farther from that eye than `near`, and as one sees it
 * at least so far beside it, in radians: or there is no such picture. */
const CHEEK = { far: 12, round: [-0.8, 0.55], up: 0.4, his: 0.52, wide: 0.86, near: 9.5, beside: 0.23 } as const
/** In two seconds (`u`, 0 to 1) it comes nearer by a hand. */
function cheek(s: State, g: Lies, to: 1 | -1, round: number, u = 0): { at: V3; aim: V3 } {
  const k = to < 0 ? 1 : -1, { at, out } = eyeNow(s, g, k), [x, y, z] = s.ride.at, l = Math.hypot(out[0], out[2]) || 1, c = Math.cos(round * k), n = Math.sin(round * k), far = CHEEK.far - 0.5 * u
  return { at: [at[0] + ((out[0] * c - out[2] * n) / l) * far, at[1] + CHEEK.up, at[2] + ((out[0] * n + out[2] * c) / l) * far], aim: mix3(at, [x, y + 2.3, z], CHEEK.his) }
}
/** From which of the two one sees them beside each other; 0: from neither. */
function cheekOf(s: State, g: Lies, to: 1 | -1): number {
  const { at } = eyeNow(s, g, to < 0 ? 1 : -1), [x, , z] = s.ride.at
  if (Math.hypot(x - at[0], z - at[2]) > CHEEK.near) return 0
  return CHEEK.round.find((round) => { const from = cheek(s, g, to, round).at, a = Math.atan2(at[2] - from[2], at[0] - from[0]) - Math.atan2(z - from[2], x - from[0]); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > CHEEK.beside }) ?? 0
}
/** A point that is under his back, and not on it. */
const beside = (g: Lies, [x, y, z]: V3): boolean => { const [a] = inside(g, x, z); return y < g.at[1] + topAt(a) - 1.5 }
/** Where his bell hangs now, and which way he looks. */
export const hookOf = (g: Lies, s: State): { at: V3; yaw: number } => hangsAt(g, s.cast[ID] as Me | undefined, s.tick)
function hangsAt(g: Lies, me: Me | undefined, t: number): { at: V3; yaw: number } {
  const turn = me ? (poseOf(me, t).turn ?? 0) * 0.3 : 0, f = frameOf(g), d = sub(HOOK, [7.4, 14.6, 0]), c = Math.cos(turn), n = Math.sin(turn)
  return { at: atIn(f, [7.4 + d[0] * c, HOOK[1] - 0.55, -d[0] * n]), yaw: g.yaw + turn }
}
/** So high his bell is, in metres. */
const BELL = 4.2
/** Up here one has to be to ring it: where the strap lies on his withers. */
const STRAP_AT: V3 = [3.4, topAt(3.4), 0]
export function layGreg(site: Site, g: Lies): void {
  const f = frameOf(g), on = (p: V3): V3 => atIn(f, p)
  site.actor(greg(g))
  site.draw((s) => gregSolid(s, f), { solid: 'only', floor: 'cloth' })
  // His tail, broad enough on top for a wheel: one ribbon without a joint. (Of boards laid end to end each had an edge, and one time in twelve that was a wall.)
  site.draw((s) => {
    s.room((RIBBON.length - 1) * 18)
    const rim = ([p, half]: (typeof RIBBON)[number], k: number, down = 0): V3 => on([p[0], p[1] - down, p[2] + half * k])
    for (let i = 1; i < RIBBON.length; i++) {
      const [a, b] = [RIBBON[i - 1]!, RIBBON[i]!], way = sub(on(b[0]), on(a[0])), n = unit(cross(f.z, way)), up: V3 = n[1] < 0 ? [-n[0], -n[1], -n[2]] : n
      s.quad(rim(a, -1), rim(b, -1), rim(b, 1), rim(a, 1), up, HIDE, 0)
      for (const k of [-1, 1]) s.quad(rim(a, k), rim(b, k), rim(b, k, 0.5), rim(a, k, 0.5), [f.z[0] * k, 0, f.z[2] * k], HIDE, 0)
    }
  }, { solid: 'only', floor: 'cloth' })
  const ground = (a: number, c: number): V3 => { const p = on([a, 0, c]); return [p[0], site.land(p[0], p[2]), p[2]] }
  site.way({
    id: 'greg.back', pull: 3.2,
    points: [...[-58, -46, -36].map((a) => ground(a, crest(a)[1])), ...RIBBON.filter((_, i) => i % 5 === 0).map(([p]) => on(p)), ...[-7, -3, 0.5, 3].map((x) => on([x, topAt(x), 0]))],
  })
  bell(site, { id: ID, at: hookOf(g, { cast: {}, tick: 0 } as unknown as State).at, note: 9, size: BELL, rained: true, on: (s) => hookOf(g, s), by: () => on(STRAP_AT) })
  // Whoever falls off him, or beside him: a cut, to outside and below, with all of the ox behind him. Going over softly the lens had flown through his neck and through his bell for a second (the lead, 2027-01-01).
  site.lens({
    id: 'greg.fell', at: on([3, 11, 0]), half: [26, 17, 26], blend: 0,
    eye(s) {
      // And until he has rolled away from there: at once his own eye would stand in the hoof.
      // And from the moment on in which he has the ox under him no longer, and not only when he has lost his cheese as well: half a second lay between the two, and the lens went through the ox's head in it.
      const r = s.ride, wheel = r.kind === 'wheel' ? r : null, high = r.at[1] - site.land(r.at[0], r.at[2]), flies = !!wheel && wheel.air > 3 && wheel.vy < -6 && high > 3, lands = s.moments.some((m) => m.kind === 'land' && s.tick - m.tick < 60 && m.power > 0.25) && beside(g, r.at)
      const off = !s.fall && wheel && (s.tick - (wheel.fell ?? -1e6) < 215 || flies || lands)
      if (!s.fall && !off) return null
      const p: V3 = s.fall ? s.fall.him.at : add(r.at, [0, 1.3, 0]), [a, c] = inside(g, p[0], p[2]), low = site.land(p[0], p[2])
      if (a < -22 || a > 21 || Math.abs(c) > 15) return null
      // On this side of the ox or on that, behind him or before him, whence one sees him (Eye.or): a hoof had lain over every third of these falls, or the whole of a leg (2027-01-01). Over the grass, and higher the higher he still is. They do not ask to which side he falls: he may lie
      // right under the middle, and then it had changed from one side to the other and back.
      const up = 0.3 * Math.max(0, p[1] - low), aim: V3 = [p[0], p[1] + 0.75, p[2]]
      const [first, ...or] = ([[3.2, 6.6, 2.1], [3.2, -6.6, 2.1], [-3, 7, 3.4], [-3, -7, 3.4], [6.2, 3, 2.4], [6.2, -3, 2.4]] as const).map(([along, aside, high]) => { const o = on([a + along, 0, c + aside]); return { at: [o[0], Math.max(site.land(o[0], o[2]) + 1.7, low + high + up), o[2]] as V3, aim } })
      return { ...first!, or, up: [0, 1, 0], wide: 0.86, both: true }
    },
  })
  // And when that face has come round: from his cheek, the two of them nose to nose, and in his eye, as large as the whole of a wheel, he who rides (two art directors, 2027-01-01: "nobody else has this picture", and it had been lost). A cut, and one back.
  site.lens({
    id: 'greg.eye', at: on([4, 19, 0]), half: [9, 9, 9], blend: 0,
    eye(s) {
      const me = s.cast[ID] as Me | undefined, t = me ? s.tick - me.rang - LOOKS : -1
      return me?.cheek && !s.fall && t >= 0 && t < T.sees && s.ride.kind === 'wheel' && Math.abs(s.ride.v) < 1.6 ? { ...cheek(s, g, me.to, me.cheek, t / T.sees), up: [0, 1, 0], wide: CHEEK.wide, both: true, soft: 0.5 } : null
    },
  })
  // When it has rung it stays on the side from which one has seen him laugh (games/alp/views.ts), and from there one sees both of them: him on the one side of the picture, and on the other the face that comes round and looks at him; and as that turns away again, the glowing peak over its horns. From the other side there was a strap with a stud
  // on it, a neck, and his back (two art directors, 2027-01-02: one of five pictures never to let out of the house). That side is not to be used for anything.
  site.lens({
    id: 'greg.look', at: on([4, 19, 0]), half: [9, 9, 9], blend: 1.4,
    eye(s, shape, own) {
      const me = s.cast[ID] as Me | undefined
      if (!me || s.fall || looks(me, s.tick) < 0.1) return null
      const [a, c] = inside(g, s.ride.at[0], s.ride.at[2]), y = s.ride.at[1] - g.at[1], [, , poll, nose] = bones(poseOf(me, s.tick))
      // As he rolls on over the neck it goes round with him until it is before him: else one saw his back again. And from there it is about him alone.
      const u = rise(3.2, 8.6, a), at = on([a + mix(-9.6, 5.4, u), y + mix(3.3, 2.2, u), c - (5.6 + 2.6 * u + 3 * Math.sin(Math.PI * u)) * me.to]), he: V3 = on([a, y + 2.4, c])
      // Its eyes and the bridge of its nose; where both are not to be had in one picture it is he who stays.
      const two = both({ ...own, soft: undefined, softer: undefined }, at, [[he, 2.9], [mix3(on(mix3(poll, nose, 0.3)), he, u), 3]], shape)
      return { ...two, wide: Math.min(1.12, two.wide), soft: 0.6 }
    },
  })
  // Whoever comes to him from the front sees a bell and a chest, if nobody lifts his eyes: then the lens goes down behind him and looks up.
  site.lens({
    id: 'greg.face', at: on([29, 5, 0]), half: [20, 9, 20], blend: 1.3, clear: true,
    eye(s) {
      const me = s.cast[ID] as Me | undefined, [a, c] = inside(g, s.ride.at[0], s.ride.at[2]), y = s.ride.at[1]
      // No farther off than he has eaten the grass short: beyond that it stands as high as a house, and the lens had been in the middle of it.
      if (!me || s.fall || a < 15 || a > 32 || Math.abs(c) > 13 || y - g.at[1] > 7) return null
      const head = on([17, 0, 0]), dx = s.ride.at[0] - head[0], dz = s.ride.at[2] - head[2], far = Math.hypot(dx, dz) || 1, [ox, oz] = [dx / far, dz / far]
      // Only for whoever goes to him or stands there; he who rolls past looks where he goes.
      if (Math.abs(s.ride.v) > 1 && -(Math.cos(s.ride.yaw) * ox - Math.sin(s.ride.yaw) * oz) < 0.55) return null
      const back = Math.min(7.4, Math.max(5, 40 - a)), from: V3 = [s.ride.at[0] + ox * back + oz * 1.6, y + 1.5, s.ride.at[2] + oz * back - ox * 1.6], top = Math.atan2(g.at[1] + 28.5 - from[1], far + back), foot = Math.atan2(-1.7, back), wide = Math.min(1.2, top - foot + 0.1)
      // Where both do not fit it is he who stays in it, from his cheese up.
      const mid = Math.min((top + foot) / 2, foot + wide / 2 - 0.05)
      return { at: from, aim: [from[0] - ox * 10, from[1] + Math.tan(mid) * 10, from[2] - oz * 10], up: [0, 1, 0], wide, both: true }
    },
  })
  site.spot('greg', ...((): [number, number, number] => { const p = ground(-62, crest(-62)[1]); return [p[0], p[2], g.yaw] })())
}
