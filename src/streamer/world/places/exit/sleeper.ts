import { add, atIn, clamp, dice, hex, mix3, mul, smooth, stamp, sub, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, green, line, oak, puff, red, sides, tau, wheat, white } from '../../../roll/props/kit'
import { CLOUD, HEARTH, tuft } from '../../cast/figures'
import { find } from '../../isle/finds'
import { rides } from '../../isle/pile'
import { drip, wisp } from '../../isle/pocket/smoke'
import { fit, shows } from '../../ride/lent'
import { say } from '../../ride/moments'
import { hobbs } from '../../things'
import { lineOf } from '../../isle/lines'
import { STUFF, type Actor, type Body, type Site, type State, type World } from '../../types'
import { glance } from './film'
import { by, HIGH, SPIT } from './ground'
import { triumphs } from './line'
import { thing } from './luggage'
import { church } from './roadside'
import { bolt, breathAt, comesRound, floor, gullet, roomAt, storm, stormSolid, type StormPose } from './storm'

// The storm that never left. It ate, and now it is full and sleeps with its mouth open across the last bit of the road: it draws
// one in and blows one out. Inside it is warm.

export const STORM = { at: [-260, HIGH, -148] as V3, yaw: 0.9 }
const f0: Frame = turned(STORM.at, STORM.yaw)
const ahead: V3 = f0.x
/** From the map into its own frame. */
const local = (p: V3): V3 => {
  const [x, y, z] = [p[0] - STORM.at[0], p[1] - STORM.at[1], p[2] - STORM.at[2]]
  return [x * f0.x[0] + z * f0.x[2], y, x * f0.z[0] + z * f0.z[2]]
}
const T = { stays: 8, tickle: 0.5, eye: 2.5, again: 7 }
/** How it sneezes him out, in seconds: it draws him up from wherever he stands, there he hangs as long as it has to, and out with him; and where he hangs, and where its lips are, in its own frame.
 * He had been here in one picture and seventeen metres away in the next, and the eye flew after him through the inside of a cloud (2026-12-31). */
const ACHOO = { up: 0.5, hangs: 0.55, out: 0.26, at: [12.5, 1.5, -0.8], lips: [18.5, 2.4, 0], flies: 2.15 } as const
/** Its left eye, in its own frame, and half its size. */
const EYE = [15.5, 13.6, -5.2] as const, BIG = 2.9
/** One is in it from here on, metres before its middle, until one is out here again. */
const IN = 14.5, OUT = 20
const DT = 1 / 60

export interface SleeperMe {
  /** The tick at which somebody squeaked, bumped into it, went in; at which it begins to sneeze, and did. 0: never. */
  heard: number
  bumped: number
  where: V3
  into: number
  tickle: number
  sneezed: number
  /** Since when it has him, and from where, in its own frame. */
  has: { tick: number; from: V3; yaw: number } | null
  /** How far its left eye is open, its brow, and the bubble at its nose. */
  eye: number
  bubble: number
  /** The cloud it pulls over its face when Grandma comes. */
  hides: number
  /** How far its face has come round to its right, where he stands on the roof of the house: a cloud wears it wherever it likes. */
  turns: number
}

const sleeper: Actor<SleeperMe> = {
  id: 'storm', at: STORM.at, wakes: 190, seen: 430,
  begin: () => ({ heard: 0, bumped: 0, where: STORM.at, into: 0, tickle: 0, sneezed: -1e6, has: null, eye: 0, bubble: 0, hides: 0, turns: 0 }),
  step(me, s, w) {
    const { t, flow } = breathAt(s.tick * DT)
    if (Math.round(t * 60) === 1) say(s, 'snore', 1, atIn(f0, [18, 6, 0]), 1)
    const popped = s.tick - me.bumped < 20 || s.tick - me.heard < 20 || me.tickle > 0
    const want = popped ? 0 : flow < 0 ? 0.35 : flow > 0 ? 2.7 : me.bubble
    me.bubble += (want - me.bubble) * (popped ? 0.6 : flow > 0 ? 0.045 : 0.03)
    const sees = me.heard > 0 && s.tick - me.heard < T.eye * 60 && !me.tickle
    me.eye += ((sees ? 1 : 0) - me.eye) * 0.16
    const r = s.ride
    const p = local(s.fall ? s.fall.him.at : r.at)
    me.hides += ((rides(s, 'grandma') && Math.hypot(p[0], p[2]) < 60 ? 1 : 0) - me.hides) * 0.05
    me.turns += clamp((triumphs(s) ? 1 : 0) - me.turns, -0.016, 0.03)
    draws(me, s, p, flow)
    if (me.has) achoo(me, s)
    else if (me.into) within(me, s, p)
    gust(me, s, p)
  },
  // From wherever on the road one sees its face: whoever tries it once from the gate and nothing happens does not try again.
  hears: 135,
  heard(me, s) {
    const p = local(s.ride.at)
    if (me.into && p[0] < 13) {
      me.tickle ||= s.tick
      return
    }
    if (me.heard && s.tick - me.heard < T.eye * 60) return
    me.heard = s.tick
    say(s, 'storm-looks', 3, atIn(f0, [16, 14, 5]), 1)
  },
  hit(me, i, hard, s) {
    if (hard < 1 || s.tick - me.bumped < 70) return
    me.bumped = s.tick
    me.where = add(s.ride.at, [0, 2.2, 0])
    say(s, 'storm-scratches', 2, me.where, i / 8)
  },
  body: () => BODIES,
  // Whoever rolls along its face to the trampoline had the eye behind him in its cheek, for half a second (2026-12-31). From within one sees out.
  hides: ({ into }) => (into ? [] : FACE),
  // While its eye is open a light goes over the whole place, from its left to its right.
  shines(me, s) {
    const u = (s.tick - me.heard) / (T.eye * 60)
    if (!me.heard || u > 1 || me.tickle) return []
    const a = STORM.yaw + 1.15 - 2.3 * u
    // So high that it begins some way before its mouth: it comes from above.
    const o = atIn(f0, [13, 7, 0])
    return [{ at: o, way: [Math.cos(a), -Math.sin(a)], reach: 120 * me.eye }]
  },
  draw(me, s, st, shot) {
    const { full } = breathAt(st.tick * DT)
    const tickled = me.tickle ? Math.min(1, (st.tick - me.tickle) / ((T.tickle + ACHOO.up + ACHOO.hangs) * 60)) : 0
    const since = (st.tick - me.sneezed) * DT
    const blown = since >= 0 && since < 0.5 ? 1 - since / 0.5 : 0
    const twitch = tickled ? Math.sin(st.tick * 0.8) * 0.06 : 0
    // All of it starts when it wakes: from its side one does not see its eye.
    const woke = (st.tick - me.heard) * DT, starts = me.heard && woke < 1.4 ? 0.9 * Math.min(1, woke / 0.12) * Math.exp(-woke * 2.6) * (0.75 + 0.25 * Math.cos(woke * 26)) : 0
    const pose: StormPose = {
      full: tickled ? 0.6 + tickled * 0.8 + twitch : blown ? -0.8 * blown : full + starts, open: [me.eye, tickled ? 0 : 0], look: toHim(st), mouth: 1 - blown * 0.1,
      brow: tickled ? tickled : me.eye * 0.7 + (blown ? -1 : 0), bubble: me.bubble,
    }
    const eye = local(shot.at)
    const inside = eye[0] < 15.5 && eye[0] > -11 && Math.abs(eye[2]) < 9.5 && eye[1] < 8.6
    const [glad, laughs] = gladWith(me, st)
    pose.full += 0.5 * laughs * Math.abs(Math.sin(st.tick * 0.17))
    const [face, wears] = comesRound(f0, pose, smooth(me.turns), glad, laughs)
    // The lamp that it ate shines through it, all the brighter the fuller it is of air and the darker the day; and where somebody has bumped into it there is a short circuit.
    const jolt = me.bumped ? Math.max(0, 1 - (st.tick - me.bumped) / 34) * (0.6 + 0.4 * Math.sin(st.tick * 1.7)) : 0
    storm(s, f0, wears, st.tick, inside, 0.3 + 0.2 * Math.max(0, pose.full) + 0.35 * (st.night ?? 0) + 1.5 * jolt + 0.6 * me.eye, face)
    if (me.hides > 0.03) for (const [x, y, z, k] of [[15.5, 13, 5, 5], [15.8, 13.4, -5, 5.2], [17, 12.6, 0, 4.4]] as const)
      tuft(s, at(f0, [x, y + (1 - me.hides) * 9, z]), [k * 0.55 * me.hides, k * 0.8 * me.hides, k * 1.05 * me.hides], CLOUD.rim, x)
    if (st.tick - me.bumped < 34 && me.bumped) {
      const top = add(atIn(f0, [4, 25, 0]), me.where, 0)
      bolt(s, top, add(me.where, [Math.sin(st.tick * 0.9) * 1.2, 0, Math.cos(st.tick * 0.7) * 1.2]), 0.42, Math.floor(st.tick / 5))
    }
    breath(s, st)
    if (since >= 0 && since < 0.9) blast(s, since)
    if (eye[0] < 45) mows(s, st)
  },
}

/** It looks first, with large eyes; then it is glad with him, as well as it can; and then it laughs until its eyes are shut, looks whether he is still there, and laughs again. */
function gladWith(me: SleeperMe, s: State): [glad: number, laughs: number] {
  const won = lineOf(s, 'exit')?.won, t = won ? (s.tick - won) * DT : 1e3
  const glad = me.turns < 0.5 ? 0 : smooth((t - 0.75) / 0.5) * smooth((me.turns - 0.5) * 2), u = won ? (t - 1.7) % 2.5 : -1
  return [glad, t < 1.7 || u < 0 ? 0 : glad * smooth(u / 0.14) * (1 - smooth((u - 1.35) / 0.2))]
}

const toHim = (s: State): [number, number] => {
  const p = local(s.ride.at)
  return [Math.max(-1, Math.min(1, (p[2] / Math.max(12, p[0])) * 1.1)), Math.max(-1, Math.min(0.4, -0.7 + p[1] / 20))]
}

/** What one runs into. Its mouth is open: its cheeks end beside it, and its muzzle hangs over it. */
const ball = (x: number, y: number, z: number, r: number): Body => ({ shape: 'ball', f: at(f0, [x, y, z]), half: [r, r, r], floor: 'cloud' })
const BODIES: readonly Body[] = [ball(10.6, 5.1, 9.8, 5.3), ball(10.6, 5.1, -9.8, 5.3), ball(1.5, 7, 16, 7), ball(1.5, 7, -16, 7), ball(7, 3, 15.6, 5), ball(7.4, 3, -16, 5),
  ball(-6, 6, 15.6, 7), ball(-6, 6, -15.6, 7), ball(-14.5, 5, 9.6, 6.2), ball(-14.5, 5, -9.6, 6.2), ball(-15.4, 6, 3.4, 6.6), ball(-15.4, 6, -3.4, 6.6)]

/** Its cheeks and what is over its mouth, as large as they are to be seen, for the eye. */
const FACE: readonly Body[] = ([[11, 5.2, 10.7, 6.3, 5.7, 5.2], [11, 5.2, -10.7, 6.3, 5.7, 5.2], [11.5, 13, 0, 7.4, 6.4, 9.4]] as const).map(([x, y, z, ...half]) => ({ shape: 'box', f: at(f0, [x, y, z]), half, floor: 'cloud' }))

/** Before its mouth it takes one along. */
function draws(me: SleeperMe, s: State, [x, y, z]: V3, flow: number) {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.rail || s.held || s.tick - me.sneezed < T.again * 60) return
  if (x < 12 || x > 29.5 || Math.abs(z) > 5 + (x - 16) * 0.2 || y > 6) return
  const pull = (flow < 0 ? 5.5 : flow > 0 ? -1.5 : 1.2) * Math.min(1, (30.5 - x) / 6)
  const to = add(mul(ahead, -pull), f0.z, -z * 0.35)
  r.at = add(r.at, to, DT)
  // It turns him to where he is going; he can still turn round.
  if (flow < 0) r.yaw += Math.sin(STORM.yaw + Math.PI - r.yaw) * 0.02
  if (!me.into && x < IN) {
    me.into = s.tick
    say(s, 'swallowed', 4, r.at, 1)
  }
}

function within(me: SleeperMe, s: State, [x, y, z]: V3) {
  const r = s.ride
  // Its breath moves one to and fro at its lips: that is neither in nor out.
  const inIt = x < OUT && x > -12
  if (!inIt && !me.tickle) {
    me.into = 0
    return
  }
  if (!me.tickle && s.tick - me.into > T.stays * 60) me.tickle = s.tick
  if (!me.tickle) return
  // It waits until he is up again.
  if (s.fall) return void me.tickle++
  if (s.tick === me.tickle + 6) say(s, 'tickle', 2, atIn(f0, [18, 9, 0]), 1)
  const long = (s.tick - me.tickle) * DT
  if (long < T.tickle) return
  if (inIt && r.kind === 'wheel' && !s.held && !s.rail) {
    me.has = { tick: s.tick, from: [x, y, z], yaw: r.yaw }
    s.held = 'storm'
  } else if (long >= T.tickle + ACHOO.up + ACHOO.hangs) sneezes(me, s)
}

function sneezes(me: SleeperMe, s: State) {
  me.tickle = me.into = 0
  me.sneezed = s.tick
  say(s, 'sneeze', 5, atIn(f0, [18, 3, 0]), 1)
}

/** Up, and he hangs there with his face to the light; out over the road, and down into the sand. */
function achoo(me: SleeperMe, s: State) {
  const r = s.ride, { tick, from, yaw } = me.has!, t = (s.tick - tick) * DT
  if (r.kind !== 'wheel' || s.held !== 'storm') return void (me.has = null)
  const lips = atIn(f0, ACHOO.lips), [dx, dz] = [SPIT[0] - lips[0], SPIT[1] - lips[2]], out = Math.atan2(-dz, dx)
  const u = smooth(t / ACHOO.up), blows = (t - ACHOO.up - ACHOO.hangs) / ACHOO.out
  const shivers = blows < 0 ? 0.09 * u * Math.sin(s.tick * 1.9) : 0
  const at = blows < 0 ? mix3(from, ACHOO.at, u) : mix3(ACHOO.at, ACHOO.lips, Math.min(1, blows) ** 1.25)
  Object.assign(r, { at: atIn(f0, [at[0] + shivers, at[1] + shivers * 0.6, at[2]]), yaw: yaw + Math.atan2(Math.sin(out - yaw), Math.cos(out - yaw)) * u, v: 0, side: 0, vy: 0, air: 9, crouch: 0, wait: null })
  r.lean = 0.22 * u * Math.sin(s.tick * 0.23)
  r.leanV = 0
  r.turn += 0.05 + 0.3 * u
  if (blows >= 0 && me.tickle) sneezes(me, s)
  if (blows < 1) return
  me.has = s.held = null
  Object.assign(r, { at: lips, yaw: out, v: Math.hypot(dx, dz) / ACHOO.flies, side: 0, vy: 14.5 * ACHOO.flies * 0.5 - 1.1, air: 20, lean: 0.2, leanV: 2.4, help: 60 })
}

/** Whoever stands before its mouth just then is blown down the road. */
function gust(me: SleeperMe, s: State, [x, y, z]: V3) {
  const u = (s.tick - me.sneezed) / 42, r = s.ride
  if (u < 0 || u > 1 || s.fall || s.held || s.rail || r.kind !== 'wheel' || r.air || x < 15 || x > 52 || y > 6 || Math.abs(z) > 5 + (x - 16) * 0.35) return
  r.at = add(r.at, ahead, 19 * (1 - u) * DT)
}

/** What comes out with him: wind, dust that it drives over the sand, and it had a cold. */
function blast(s: Sink, since: number) {
  for (let i = 0; i < 46; i++) {
    const [a, b, c] = [dice(i * 3 + 200), dice(i * 3 + 201), dice(i * 3 + 202)], t = since - a * 0.22, gone = t / 0.6
    if (gone < 0 || gone > 1) continue
    // Fast at its lips, and slower and slower.
    const far = 15 + 34 * (1 - (1 - gone) ** 2.2), wide = 2.6 + (far - 15) * 0.34, z = (c * 2 - 1) * wide, fades = 1 - gone * gone
    if (i % 3 === 2) {
      const y = 1 + b * 4.4 + 3.2 * gone - 8 * gone * gone
      if (y > 0.1) drip(atIn(f0, [far, y, z * 0.8]), sub(atIn(f0, [far + 3, y + 1 - 4 * gone, z * 0.8 * (1 + 3 / far)]), atIn(f0, [far, y, z * 0.8])), 1.7 * fades)
      continue
    }
    const y = i % 3 ? 0.12 + 0.3 * b : 0.8 + b * (3.6 + (far - 15) * 0.12), long = (6.5 - 3.5 * gone) * fades, o = atIn(f0, [far, y, z])
    wisp(o, sub(atIn(f0, [far + long, y, z * (1 + long / (far + 4))]), o), (i % 3 ? 0.26 : 0.16) * fades, i % 3 ? [1, 0.93, 0.8] : wheat, 0.95 * fades)
  }
}

// ---- its breath: streaks of dust, cans, a bush, that go to and fro with it

function breath(s: Sink, st: State) {
  const { full, flow, t } = breathAt(st.tick * DT)
  if (Math.abs(flow) > 0.05) for (let i = 0; i < 34; i++) {
    const [a, b, c] = [dice(i * 3 + 1), dice(i * 3 + 2), dice(i * 3 + 3)]
    const speed = flow < 0 ? 0.55 : 1.15
    const u = (((t * speed + a) % 1) + 1) % 1
    // In: from the road into the mouth. Out: the other way, and wider.
    const x = flow < 0 ? 44 - 28 * u : 18 + 34 * u
    const wide = 1.5 + (x - 16) * 0.3
    // Most of it is dust that runs over the ground; a few streaks are in the air.
    const y = i % 5 ? 0.05 + 0.02 * (i % 4) : 0.5 + b * Math.min(5, 1.5 + (x - 16) * 0.14)
    const z = (c * 2 - 1) * wide
    const long = (flow < 0 ? 1.7 : 3.2) * Math.abs(flow) * Math.sin(u * Math.PI)
    if (long < 0.2) continue
    const bow = Math.sin(i + x * 0.12) * 0.3, o = atIn(f0, [x, y + 0.06, z + bow])
    wisp(o, sub(atIn(f0, [x + long, y + 0.06, z * (1 + long * 0.012) + bow]), o), (i % 5 ? 0.1 : 0.06) * Math.abs(flow), i % 3 ? [1, 0.93, 0.8] : wheat, 0.85)
  }
  // It rains out of it, all round, and nowhere else.
  for (let i = 0; i < 34; i++) {
    const a = 0.75 + dice(i + 50) * 4.8
    const u = (st.tick * 0.028 + dice(i + 90)) % 1
    const p = atIn(f0, [Math.cos(a) * 18.5, 6.4 * (1 - u), Math.sin(a) * 21])
    drip(p, DOWN, 0.9)
  }
  // Two cans and a bush belong to nobody: they roll with every breath.
  for (const [i, z, far, r] of [[0, -3.5, 30, 0.2], [1, 2.5, 33, 0.2], [2, 5.5, 36, 0.55]] as const) {
    const x = far - full * (8 + i)
    const p = atIn(f0, [x, r, z + Math.sin(x * 0.5 + i) * 0.7])
    const g = turned(p, STORM.yaw, 0, -x / r)
    if (i < 2) {
      const h = at(g, [0, 0, 0], 0, tau / 4)
      line(s, h, [0, -0.28, 0], [0, 0.28, 0], r, i ? red : gold, 9)
      line(s, h, [0, -0.1, 0], [0, 0.1, 0], r + 0.008, white, 9)
    } else for (let k = 0; k < 7; k++) {
      const h = at(g, [0, 0, 0], k * 2.4, k * 1.7, k)
      for (let m = 1; m < 5; m++) line(s, h, [Math.cos(m) * r, Math.sin(m) * r, 0], [Math.cos(m + 1) * r, Math.sin(m + 1) * r, 0], 0.03, wheat, 3)
    }
  }
}
const DOWN: V3 = [0, -1, 0]

// ---- what is in it

/** The lawn. That is all, for ever. */
const LAWN = { x0: -7, x1: 4.5, z: -3.4, wide: 1.9 }
function mows(s: Sink, st: State) {
  const long = LAWN.x1 - LAWN.x0 - 2.6
  const t = (st.tick * DT * 1.1) % (long * 2)
  const back = t > long
  const x = LAWN.x0 + 1.3 + (back ? long * 2 - t : t)
  const near = local(st.ride.at)
  // He nods. He does not stop.
  const nod = Math.hypot(near[0] - x, near[2] - LAWN.z) < 9 ? Math.max(0, Math.sin(st.tick * 0.12)) * 0.07 : 0
  const g = at(f0, [x, 0.06, LAWN.z + (back ? 0.75 : -0.75)], back ? Math.PI : 0, 0, -nod)
  hobbs.pose(s, g, { time: st.tick * DT * 1.3 })
  for (let i = 0; i < 6; i++) {
    const u = (st.tick * 0.035 + i / 6) % 1
    puff(s, at(g, [0.7 - u * 0.5, 0.45 + u * (1.4 - u * 1.5), 0.5 + u * (0.6 + dice(i) * 0.6)]), [0.07, 0.03, 0.05], green, 4, 0, 2)
  }
}

export function theStorm(site: Site): void {
  site.draw((s) => gullet(s, f0), { solid: 'only', floor: 'cloud' })
  site.draw((s) => floor(s, f0), { solid: true, floor: 'cloth', seen: 120 })
  site.draw((s) => stormSolid(s, f0), { solid: 'only', floor: 'cloud' })
  site.draw((s) => {
    // The strip of lawn, mown in two colours.
    const { x0, x1, z, wide } = LAWN
    for (const k of sides) s.quad(atIn(f0, [x0, 0.07, z + Math.min(0, k * wide)]), atIn(f0, [x1, 0.07, z + Math.min(0, k * wide)]), atIn(f0, [x1, 0.07, z + Math.max(0, k * wide)]), atIn(f0, [x0, 0.07, z + Math.max(0, k * wide)]), [0, 1, 0],
      k > 0 ? hex(0x8fd45c) : hex(0x67b84a), STUFF.flat)
    // What it took from others: the good TV, an armchair before it, a church that leans.
    stamp(s, thing('tv', 1), at(f0, [-6.9, 0.05, 0.6], 1.35))
    stamp(s, thing('armchair'), at(f0, [-3.6, 0.05, -0.3], -1.75))
    stamp(s, thing('gascan'), at(f0, [2.2, 0.05, 6.4], 0.6))
    const c = at(f0, [-7.6, -0.1, 5.4], -0.5, 0.1, 0.05)
    const small = { ...c, x: mul(c.x, 0.42), y: mul(c.y, 0.42), z: mul(c.z, 0.42) }
    church(s, small, 0.4)
    for (const [x, z2, r] of [[0.5, -6.6, 0.4], [3.4, -5.9, -0.5]] as const) line(s, f0, [x, 0, z2], [x + r, 5.4, z2 + 0.6], 0.15, oak, 9)
  }, { solid: true, floor: 'wood', seen: 120 })
  site.actor(sleeper)
  // It sneezes: one sees that from the road, all of its face, and him in its mouth; he comes at one, and over one.
  site.lens({ id: 'exit.achoo', at: atIn(f0, [22, 6, 8]), half: [44, 20, 44], blend: 0, eye(s, shape) {
    const me = s.cast.storm as SleeperMe | undefined, since = me ? (s.tick - me.sneezed) * DT : 9
    if (!me?.has && !(since >= 0 && since < ACHOO.out + 0.95 && !s.fall && s.ride.kind === 'wheel' && s.ride.air)) return null
    const e = { at: atIn(f0, [46, 7, 15]), aim: atIn(f0, [15, 8.4, 0.4]), up: [0, 1, 0] as V3, wide: fit(0.84, shape) }
    return me?.has || shows(e, add(s.ride.at, [0, 4.4, 0]), shape) ? e : null
  } })
  // In there the eye goes in behind him, through its mouth, and stays under its roof.
  site.lens({ id: 'exit.inside', at: atIn(f0, [2, 4, 0]), half: [21, 7, 21], blend: 0.7, eye(s) {
    const him = s.fall ? s.fall.him.at : add(s.ride.at, [0, 1.9, 0])
    const [x, y, z] = local(him)
    const me = s.cast.storm as SleeperMe | undefined
    if (!me?.into || me.has || x > OUT || x < -12 || Math.abs(z) > 10 || y > 9) return null
    const back = Math.min(x + 8.4, 19)
    const [wide, high] = roomAt(back)
    const most = Math.max(0.8, wide - 2.6)
    const aside = Math.max(-most, Math.min(most, z * 0.5 + 2.4))
    return { at: atIn(f0, [back, high * 0.72, aside]), aim: atIn(f0, [x - 1.6, y + 0.35, z * 0.75 - 0.6]), up: [0, 1, 0], wide: 1.02 }
  } })
  // It looks down at whoever has squeaked, and he looks up.
  site.lens({ id: 'exit.looks', at: STORM.at, half: [150, 40, 150], blend: 0.5, eye(s, shape, own) {
    const me = s.cast.storm as SleeperMe | undefined
    if (!me?.heard || me.into || me.tickle || s.fall || s.tick - me.heard > T.eye * 60 || local(s.ride.at)[0] < IN) return null
    return glance(own, shape, s.ride.at, atIn(f0, EYE), BIG)
  } })
  const lamp = atIn(f0, [HEARTH[0] + 2.4, 0.05, HEARTH[2]])
  find(site, 'lamp', lamp[0], lamp[2], { y: lamp[1], abs: true })
  // The road under its breath, and a pocket of it right before its mouth.
  const [a, b] = [by(101, 0), by(134, 0)]
  site.air({ id: 'exit.breath', at: [(a[0] + b[0]) / 2, HIGH + 2, (a[1] + b[1]) / 2], half: [Math.abs(a[0] - b[0]) / 2 + 3, 5, Math.abs(a[1] - b[1]) / 2 + 3], blow: (t) => {
    const { flow } = breathAt(t)
    const k = flow < 0 ? 4.2 * flow : 9 * flow
    return [ahead[0] * k, 0, ahead[2] * k]
  } })
}
